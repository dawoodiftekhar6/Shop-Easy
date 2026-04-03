import mongoose from "mongoose";
import { GridFSBucket } from "mongodb";
const BUCKET_NAME = "uploads";
const getDb = () => {
  if (!mongoose.connection?.db) {
    throw new Error("MongoDB not connected");
  }

  return mongoose.connection.db;
};

const getBucket = () => {
  return new GridFSBucket(getDb(), {
    bucketName: BUCKET_NAME,
  });
};

const getFilesCollection = () => {
  return getDb().collection(`${BUCKET_NAME}.files`);
};

const getChunksCollection = () => {
  return getDb().collection(`${BUCKET_NAME}.chunks`);
};

const toObjectId = (fileId) => {
  if (fileId instanceof mongoose.Types.ObjectId) {
    return fileId;
  }

  const id = String(fileId || "").trim();

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid file id");
  }

  return new mongoose.Types.ObjectId(id);
};

const isReadableStream = (value) => {
  return value && typeof value.pipe === "function";
};

const isMissingFileError = (error) => {
  const message =
    error instanceof Error ? error.message : String(error ?? "");

  return (
    message.includes("FileNotFound") ||
    message.includes("File not found") ||
    error?.code === 26
  );
};

/* ================= UPLOAD ================= */
/*
  Supports both:
  1. stream upload (recommended for large files)
  2. buffer upload (for old code / small files)

  Example:
  uploadTogridFS({
    stream: part.file,
    originalname: part.filename,
    mimetype: part.mimetype
  })
*/
export const uploadTogridFS = ({
  stream,
  buffer,
  originalname,
  mimetype,
  metadata = {},
}) => {
  return new Promise((resolve, reject) => {
    try {
      const bucket = getBucket();

      const uploadStream = bucket.openUploadStream(
        String(originalname || "file"),
        {
          contentType: mimetype || "application/octet-stream",
          metadata,
        }
      );

      uploadStream.on("finish", () => {
        resolve(String(uploadStream.id));
      });

      uploadStream.on("error", (error) => {
        reject(error);
      });

      if (isReadableStream(stream)) {
        stream.on("error", (error) => {
          reject(error);
        });

        stream.pipe(uploadStream);
        return;
      }

      if (buffer) {
        uploadStream.end(buffer);
        return;
      }

      reject(new Error("Either stream or buffer is required for upload"));
    } catch (error) {
      reject(error);
    }
  });
};

/* ================= FILE INFO ================= */
export const getFileInfoFromgridFS = async (fileId) => {
  const objectId = toObjectId(fileId);

  const files = await getFilesCollection()
    .find({ _id: objectId })
    .limit(1)
    .toArray();

  return files[0] ?? null;
};

/* ================= DOWNLOAD ================= */
export const getFileStream = (fileId) => {
  const bucket = getBucket();
  return bucket.openDownloadStream(toObjectId(fileId));
};

/* ================= DELETE ONE ================= */
/*
  GridFSBucket.delete(objectId) normally deletes:
  - uploads.files document
  - uploads.chunks documents

  Extra fallback:
  if file doc is already missing but chunks still exist,
  manual cleanup also runs.
*/
export const deleteFileFromgridFS = async (fileId) => {
  const objectId = toObjectId(fileId);
  const bucket = getBucket();

  try {
    await bucket.delete(objectId);

    return {
      success: true,
      fileId: String(objectId),
      deletedFromFiles: true,
      deletedFromChunks: true,
    };
  } catch (error) {
    if (!isMissingFileError(error)) {
      throw error;
    }

    const [fileDeleteResult, chunksDeleteResult] = await Promise.all([
      getFilesCollection().deleteOne({ _id: objectId }),
      getChunksCollection().deleteMany({ files_id: objectId }),
    ]);

    return {
      success: true,
      fileId: String(objectId),
      deletedFromFiles: fileDeleteResult.deletedCount > 0,
      deletedFromChunks: chunksDeleteResult.deletedCount > 0,
      orphanCleanup: true,
    };
  }
};

/* ================= DELETE MANY ================= */
export const deleteManyFilesFromgridFS = async (fileIds = []) => {
  const results = [];

  for (const id of fileIds) {
    try {
      const result = await deleteFileFromgridFS(id);
      results.push(result);
    } catch (error) {
      results.push({
        success: false,
        fileId: String(id),
        error: error instanceof Error ? error.message : "Delete failed",
      });
    }
  }

  return results;
};