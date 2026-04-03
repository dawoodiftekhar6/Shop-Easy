export interface ReviewItem {
  reviewKey: string;
  productId: string;
  name: string;
  image: string;
  completedAt: string;
}

export interface ReviewData {
  productId: string;
  rating: number;
  review: string;
}

export interface SavedReview {
  rating: number;
  review: string;
}

export interface ReviewModalProps {
  item: ReviewItem;
  initialReview?: SavedReview | null;
  onClose: () => void;
  onSubmit: (data: ReviewData) => Promise<void>;
}

export interface ReviewCardProps {
  item: ReviewItem;
  existingReview?: SavedReview | null;
  onReview: (item: ReviewItem) => void;
}
