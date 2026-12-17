
import { useEffect, useState } from "react";
import {
  getWishlist,
  getProductById,
  removeFromWishlist,
} from "../services/api";

function Wishlist({ onClose, onOpenProduct }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removingId, setRemovingId] = useState(null);

  const loadWishlist = async () => {
    try {
      setLoading(true);
      setError("");

      const wishlist = await getWishlist();

      const detailedItems = await Promise.all(
        wishlist.map(async (item) => {
          const product = await getProductById(item.product_id);

          return {
            ...item,
            product,
          };
        })
      );

      setItems(detailedItems);
    } catch (err) {
      setError(err.message || "Unable to load wishlist.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWishlist();
  }, []);

  const handleRemove = async (wishlistId) => {
    try {
      setRemovingId(wishlistId);
      setError("");

      await removeFromWishlist(wishlistId);

      setItems((previousItems) =>
        previousItems.filter((item) => item.id !== wishlistId)
      );
    } catch (err) {
      setError(err.message || "Unable to remove product.");
    } finally {
      setRemovingId(null);
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status" />
        <p className="mt-3">Loading your wishlist...</p>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">My Wishlist</h2>
          <p className="text-muted mb-0">
            {items.length} saved product(s)
          </p>
        </div>

        <button
          className="btn btn-outline-secondary"
          onClick={onClose}
        >
          <i className="bi bi-arrow-left me-2" />
          Continue Shopping
        </button>
      </div>

      {error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      {items.length === 0 ? (
        <div className="text-center py-5">
          <i className="bi bi-heart display-1 text-muted" />
          <h4 className="mt-3">Your wishlist is empty</h4>
          <p className="text-muted">
            Save products you like and find them here later.
          </p>
          <button
            className="btn btn-primary"
            onClick={onClose}
          >
            Explore Products
          </button>
        </div>
      ) : (
        <div className="row g-4">
          {items.map((item) => {
            const product = item.product;

            return (
              <div className="col-12 col-sm-6 col-lg-4 col-xl-3" key={item.id}>
                <div className="card h-100 shadow-sm">
                  <img
                    src={product.image_url || "https://placehold.co/400x400?text=Product"}
                    className="card-img-top"
                    alt={product.name}
                    style={{
                      height: "230px",
                      objectFit: "cover",
                    }}
                  />

                  <div className="card-body d-flex flex-column">
                    <h5 className="card-title">
                      {product.name}
                    </h5>

                    <p className="fw-bold mb-3">
                      ₹{product.price}
                    </p>

                    <div className="mt-auto d-flex gap-2">
                      <button
                        className="btn btn-primary flex-grow-1"
                        onClick={() => onOpenProduct(product.id)}
                      >
                        View Product
                      </button>

                      <button
                        className="btn btn-outline-danger"
                        title="Remove from wishlist"
                        disabled={removingId === item.id}
                        onClick={() => handleRemove(item.id)}
                      >
                        {removingId === item.id ? (
                          <span className="spinner-border spinner-border-sm" />
                        ) : (
                          <i className="bi bi-trash" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Wishlist;
