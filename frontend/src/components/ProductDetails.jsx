
import { useEffect, useState } from "react";
import {
  getProductById,
  getProductVariants,
  getProductReviews,
  addProductReview,
} from "../services/api";
import "./ProductDetails.css";

const API_BASE_URL = "http://127.0.0.1:8000";

function ProductDetails({ productId, onClose, onAddToCart }) {
  const [product, setProduct] = useState(null);
  const [variants, setVariants] = useState([]);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);

  // Review states
  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState("");

  // Size recommendation states
  const [measurements, setMeasurements] = useState({
    chest: "",
    waist: "",
    height: "",
    weight: "",
  });
  const [recommendation, setRecommendation] = useState(null);
  const [sizeLoading, setSizeLoading] = useState(false);
  const [sizeError, setSizeError] = useState("");

  // General states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProductDetails() {
      try {
        setLoading(true);
        setError("");

        const [productData, variantData, reviewData] =
          await Promise.all([
            getProductById(productId),
            getProductVariants(productId),
            getProductReviews(productId),
          ]);

        setProduct(productData);
        setVariants(variantData);
        setReviews(reviewData);

        const availableVariant = variantData.find(
          (variant) => variant.stock_quantity > 0
        );

        setSelectedVariant(availableVariant || null);
        setQuantity(1);
      } catch (err) {
        setError(err.message || "Unable to load product details.");
      } finally {
        setLoading(false);
      }
    }

    loadProductDetails();
  }, [productId]);

  const sizes = [...new Set(variants.map((variant) => variant.size))];

  const colors = [
    ...new Set(
      variants
        .filter(
          (variant) => variant.size === selectedVariant?.size
        )
        .map((variant) => variant.color)
    ),
  ];

  const averageRating =
    reviews.length > 0
      ? (
          reviews.reduce(
            (total, review) => total + review.rating,
            0
          ) / reviews.length
        ).toFixed(1)
      : "0.0";

  function handleSizeChange(size) {
    const matchingVariant = variants.find(
      (variant) =>
        variant.size === size &&
        variant.stock_quantity > 0
    );

    if (matchingVariant) {
      setSelectedVariant(matchingVariant);
      setQuantity(1);
    }
  }

  function handleColorChange(color) {
    const matchingVariant = variants.find(
      (variant) =>
        variant.size === selectedVariant?.size &&
        variant.color === color &&
        variant.stock_quantity > 0
    );

    if (matchingVariant) {
      setSelectedVariant(matchingVariant);
      setQuantity(1);
    }
  }

  function handleAddToCart() {
    if (!selectedVariant) {
      setError("Please select an available size and colour.");
      return;
    }

    onAddToCart(selectedVariant.id, quantity);
  }

  // Size recommendation
  async function handleSizeRecommendation(event) {
    event.preventDefault();

    setSizeError("");
    setRecommendation(null);

    if (!localStorage.getItem("access_token")) {
      setSizeError("Please login to get a size recommendation.");
      return;
    }

    const values = Object.values(measurements);

    if (
      values.some(
        (value) => value === "" || !Number.isFinite(Number(value)) || Number(value) <= 0
      )
    ) {
      setSizeError("Please enter valid measurements in all fields.");
      return;
    }

    try {
      setSizeLoading(true);

      const token = localStorage.getItem("access_token");

      const response = await fetch(
        `${API_BASE_URL}/size-recommendations/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            chest: Number(measurements.chest),
            waist: Number(measurements.waist),
            height: Number(measurements.height),
            weight: Number(measurements.weight),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to generate size recommendation."
        );
      }

      setRecommendation(data);
    } catch (err) {
      setSizeError(
        err.message || "Unable to generate size recommendation."
      );
    } finally {
      setSizeLoading(false);
    }
  }

  // Submit product review
  async function handleSubmitReview(event) {
    event.preventDefault();

    setReviewError("");
    setReviewSuccess("");

    if (!localStorage.getItem("access_token")) {
      setReviewError("Please login before submitting a review.");
      return;
    }

    if (comment.trim().length < 5) {
      setReviewError("Your comment must contain at least 5 characters.");
      return;
    }

    try {
      setSubmittingReview(true);

      const newReview = await addProductReview(
        productId,
        rating,
        comment.trim()
      );

      setReviews((previousReviews) => [
        newReview,
        ...previousReviews,
      ]);

      setComment("");
      setRating(5);
      setReviewSuccess("Your review was submitted successfully!");
    } catch (err) {
      setReviewError(err.message || "Unable to submit review.");
    } finally {
      setSubmittingReview(false);
    }
  }

  if (loading) {
    return (
      <div className="product-details-overlay">
        <div className="product-details-card">
          <p className="text-center">
            Loading product details...
          </p>
        </div>
      </div>
    );
  }

  if (error && !product) {
    return (
      <div
        className="product-details-overlay"
        onClick={onClose}
      >
        <div
          className="product-details-card"
          onClick={(event) => event.stopPropagation()}
        >
          <button className="details-close" onClick={onClose}>
            &times;
          </button>
          <div className="alert alert-danger">{error}</div>
        </div>
      </div>
    );
  }

  if (!product) return null;

  return (
    <div
      className="product-details-overlay"
      onClick={onClose}
    >
      <div
        className="product-details-card"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          className="details-close"
          onClick={onClose}
          aria-label="Close product details"
        >
          &times;
        </button>

        <div className="row g-4">
          {/* Product image */}
          <div className="col-md-6">
            <img
              className="details-product-image"
              src={
                product.image_url ||
                "https://placehold.co/600x700?text=No+Image"
              }
              alt={product.name}
            />
          </div>

          {/* Product information */}
          <div className="col-md-6">
            <span className="eyebrow">
              STYLEHUB COLLECTION
            </span>

            <h2 className="mt-2">{product.name}</h2>

            <h4 className="my-3">
              ₹{Number(product.price).toLocaleString("en-IN")}
            </h4>

            <p>{product.description}</p>

            <div className="mb-3">
              <span className="text-warning fs-5">
                {"★".repeat(Math.round(Number(averageRating)))}
                {"☆".repeat(
                  5 - Math.round(Number(averageRating))
                )}
              </span>

              <span className="ms-2 text-muted">
                {averageRating} ({reviews.length} reviews)
              </span>
            </div>

            <hr />

            {variants.length === 0 ? (
              <p className="text-danger">
                No product variants are currently available.
              </p>
            ) : (
              <>
                {/* Size selection */}
                <div className="mb-4">
                  <label className="form-label fw-semibold">
                    Select size
                  </label>

                  <div className="d-flex flex-wrap gap-2">
                    {sizes.map((size) => {
                      const hasStock = variants.some(
                        (variant) =>
                          variant.size === size &&
                          variant.stock_quantity > 0
                      );

                      return (
                        <button
                          key={size}
                          className={`btn ${
                            selectedVariant?.size === size
                              ? "btn-dark"
                              : "btn-outline-dark"
                          }`}
                          disabled={!hasStock}
                          onClick={() => handleSizeChange(size)}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Find My Size */}
                <div className="card p-3 mb-4">
                  <h5 className="fw-bold mb-2">
                    <i className="bi bi-rulers me-2"></i>
                    Find My Size
                  </h5>

                  <p className="text-muted small">
                    Enter your body measurements to get a size
                    recommendation.
                  </p>

                  <form onSubmit={handleSizeRecommendation}>
                    <div className="row g-3">
                      {[
                        { name: "chest", label: "Chest (cm)" },
                        { name: "waist", label: "Waist (cm)" },
                        { name: "height", label: "Height (cm)" },
                        { name: "weight", label: "Weight (kg)" },
                      ].map((field) => (
                        <div className="col-6" key={field.name}>
                          <label className="form-label">
                            {field.label}
                          </label>

                          <input
                            type="number"
                            className="form-control"
                            min="1"
                            step="0.1"
                            required
                            value={measurements[field.name]}
                            onChange={(event) => {
                              setMeasurements((previous) => ({
                                ...previous,
                                [field.name]: event.target.value,
                              }));

                              setRecommendation(null);
                              setSizeError("");
                            }}
                          />
                        </div>
                      ))}
                    </div>

                    {sizeError && (
                      <div className="alert alert-danger mt-3 mb-0">
                        {sizeError}
                      </div>
                    )}

                    <button
                      type="submit"
                      className="btn btn-outline-dark w-100 mt-3"
                      disabled={sizeLoading}
                    >
                      {sizeLoading
                        ? "Calculating..."
                        : "Get My Recommended Size"}
                    </button>
                  </form>

                  {recommendation && (
                    <div className="alert alert-success mt-3 mb-0">
                      <h6 className="fw-bold">
                        Your Size Recommendation
                      </h6>

                      <h4>
                        {recommendation.recommended_size}
                      </h4>

                      {recommendation.fit_warning && (
                        <p className="mb-0 small">
                          {recommendation.fit_warning}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Colour selection */}
                <div className="mb-4">
                  <label className="form-label fw-semibold">
                    Select colour
                  </label>

                  <div className="d-flex flex-wrap gap-2">
                    {colors.map((color) => {
                      const hasStock = variants.some(
                        (variant) =>
                          variant.size === selectedVariant?.size &&
                          variant.color === color &&
                          variant.stock_quantity > 0
                      );

                      return (
                        <button
                          key={color}
                          className={`btn ${
                            selectedVariant?.color === color
                              ? "btn-dark"
                              : "btn-outline-dark"
                          }`}
                          disabled={!hasStock}
                          onClick={() => handleColorChange(color)}
                        >
                          {color}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Stock and quantity */}
                {selectedVariant && (
                  <>
                    <p className="text-success small">
                      {selectedVariant.stock_quantity} available
                    </p>

                    <div className="mb-4">
                      <label className="form-label fw-semibold">
                        Quantity
                      </label>

                      <input
                        type="number"
                        className="form-control"
                        style={{ maxWidth: "120px" }}
                        min="1"
                        max={selectedVariant.stock_quantity}
                        value={quantity}
                        onChange={(event) => {
                          const value = Number(event.target.value);

                          if (
                            Number.isInteger(value) &&
                            value >= 1 &&
                            value <= selectedVariant.stock_quantity
                          ) {
                            setQuantity(value);
                          }
                        }}
                      />
                    </div>
                  </>
                )}
              </>
            )}

            {error && (
              <div className="alert alert-danger">{error}</div>
            )}

            <button
              className="btn btn-dark btn-lg w-100"
              disabled={!selectedVariant}
              onClick={handleAddToCart}
            >
              Add to cart
            </button>
          </div>
        </div>

        <hr className="my-4" />

        {/* Customer Reviews */}
        <section className="product-reviews">
          <h3 className="fw-bold mb-3">Customer Reviews</h3>

          <div className="mb-4">
            <h4>
              {averageRating} / 5
              <span className="text-warning ms-2">★</span>
            </h4>

            <p className="text-muted">
              Based on {reviews.length} customer review(s)
            </p>
          </div>

          {/* Submit review */}
          <div className="card p-3 mb-4">
            <h5 className="fw-semibold">Write a Review</h5>

            <form onSubmit={handleSubmitReview}>
              <label className="form-label mt-2">
                Your Rating
              </label>

              <div className="d-flex gap-2 mb-3">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className="btn btn-link p-0 fs-3 text-decoration-none"
                    style={{
                      color: star <= rating ? "#ffc107" : "#ccc",
                    }}
                    onClick={() => setRating(star)}
                    aria-label={`Rate ${star} out of 5`}
                  >
                    ★
                  </button>
                ))}
              </div>

              <label className="form-label">
                Your Comment
              </label>

              <textarea
                className="form-control mb-3"
                rows="3"
                minLength="5"
                maxLength="2000"
                placeholder="Share your experience with this product..."
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                required
              />

              {reviewError && (
                <div className="alert alert-danger">
                  {reviewError}
                </div>
              )}

              {reviewSuccess && (
                <div className="alert alert-success">
                  {reviewSuccess}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-dark"
                disabled={submittingReview}
              >
                {submittingReview
                  ? "Submitting..."
                  : "Submit Review"}
              </button>
            </form>
          </div>

          {/* Existing reviews */}
          {reviews.length === 0 ? (
            <p className="text-muted">
              No reviews yet. Be the first to review this product!
            </p>
          ) : (
            <div className="d-flex flex-column gap-3">
              {reviews.map((review) => (
                <div
                  className="border rounded p-3"
                  key={review.id}
                >
                  <div className="d-flex justify-content-between flex-wrap">
                    <strong>
                       {review.user_name}
                    </strong>

                    <small className="text-muted">
                      {new Date(
                        review.created_at
                      ).toLocaleDateString()}
                    </small>
                  </div>

                  <div className="text-warning my-2">
                    {"★".repeat(review.rating)}
                    {"☆".repeat(5 - review.rating)}
                  </div>

                  <p className="mb-0">{review.comment}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default ProductDetails;
