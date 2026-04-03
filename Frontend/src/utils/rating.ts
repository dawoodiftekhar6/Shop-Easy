type ReviewLike = {
  rating?: number | string | null;
};

type RatingSource = {
  rating?: number | string | null;
  reviews?: ReviewLike[] | null;
  numReviews?: number | string | null;
  reviewCount?: number | string | null;
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const toNumber = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const getAverageRating = (source?: RatingSource) => {
  const reviews = Array.isArray(source?.reviews) ? source.reviews : [];
  const reviewCount = Math.max(
    toNumber(source?.numReviews),
    toNumber(source?.reviewCount),
    reviews.length
  );

  if (reviews.length > 0) {
    const total = reviews.reduce((sum, review) => sum + toNumber(review?.rating), 0);
    return clamp(total / reviews.length, 0, 5);
  }

  if (reviewCount <= 0) {
    return 0;
  }

  return clamp(toNumber(source?.rating), 0, 5);
};

export const roundRatingToHalf = (rating: number) =>
  Math.round(clamp(rating, 0, 5) * 2) / 2;

export const getStarFillPercentage = (rating: number, starIndex: number) => {
  const roundedRating = roundRatingToHalf(rating);
  const fill = clamp(roundedRating - starIndex, 0, 1);
  return fill * 100;
};
