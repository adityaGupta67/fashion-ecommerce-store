
import { useState } from "react";
import {
  checkoutOrder,
  processMockPayment,
} from "../services/api";
import "./Checkout.css";

function Checkout({ onClose, onOrderPlaced }) {
  const [shippingAddress, setShippingAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pendingOrder, setPendingOrder] = useState(null);
  const [paymentProcessing, setPaymentProcessing] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!shippingAddress.trim().length >= 10) {
        setError("Shipping address must contain at least 10 characters.");
      return;
    }

    try {
      setLoading(true);

      const order = await checkoutOrder(
        shippingAddress.trim(),
        paymentMethod
      );

      if (paymentMethod === "cod") {
        onOrderPlaced(order);
        return;
      }

      // Online order created. Now show mock payment screen.
      setPendingOrder(order);
    } catch (err) {
      setError(err.message || "Checkout failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };


const handleMockPayment = async (result) => {
  if (!pendingOrder) return;

  setError("");

  try {
    setPaymentProcessing(true);

    const updatedOrder = await processMockPayment(
      pendingOrder.id,
      result
    );

    if (result === "success") {
      onOrderPlaced(updatedOrder);
    } else {
      setPendingOrder(updatedOrder);
      setError(
        "Payment failed. Your order is saved. You can retry the payment."
      );
    }
  } catch (err) {
    setError(
      err.message || "Payment processing failed. Please try again."
    );
  } finally {
    setPaymentProcessing(false);
  }
};


  // Mock online payment screen
  if (pendingOrder) {
    return (
      <div className="checkout-overlay">
        <div className="checkout-panel">
          <div className="checkout-header">
            <div>
              <h2>Online Payment</h2>
              <p>Complete your mock payment</p>
            </div>

            <button
              type="button"
              className="checkout-close"
              onClick={onClose}
              aria-label="Close payment"
              disabled={paymentProcessing}
            >
              &times;
            </button>
          </div>

          <div className="text-center py-4">
            <h4>Order #{pendingOrder.id}</h4>

            <p className="text-muted">
              Amount to pay
            </p>

            <h2>
              ₹{Number(pendingOrder.total_amount).toLocaleString("en-IN")}
            </h2>

            <p className="text-muted mt-3">
              This is a simulated payment for project testing.
              No real money will be charged.
            </p>
          </div>

          {error && (
            <div className="alert alert-danger">
              {error}
            </div>
          )}

          <div className="d-grid gap-3">
            <button
              type="button"
              className="btn btn-success"
              disabled={paymentProcessing}
              onClick={() => handleMockPayment("success")}
            >
              {paymentProcessing
                ? "Processing..."
                : "Simulate Payment Success"}
            </button>

            <button
              type="button"
              className="btn btn-outline-danger"
              disabled={paymentProcessing}
              onClick={() => handleMockPayment("failure")}
            >
              Simulate Payment Failure
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-overlay">
      <div className="checkout-panel">
        <div className="checkout-header">
          <div>
            <h2>Checkout</h2>
            <p>Complete your order details</p>
          </div>

          <button
            type="button"
            className="checkout-close"
            onClick={onClose}
            aria-label="Close checkout"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="form-label">
              Shipping Address
            </label>

            <textarea
              className="form-control"
              rows="4"
              placeholder="Enter your complete shipping address"
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              required
            />
          </div>

          <div className="mb-4">
            <label className="form-label">
              Payment Method
            </label>

            <div className="checkout-payment-option">
              <label>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cod"
                  checked={paymentMethod === "cod"}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                />

                <span>
                  <strong>Cash on Delivery</strong>
                  <small>Pay when your order arrives</small>
                </span>
              </label>
            </div>

            <div className="checkout-payment-option">
              <label>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="online"
                  checked={paymentMethod === "online"}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                />

                <span>
                  <strong>Online Payment</strong>
                  <small>Continue to simulated payment</small>
                </span>
              </label>
            </div>
          </div>

          {error && (
            <div className="alert alert-danger">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="checkout-submit-btn"
            disabled={loading}
          >
            {loading ? "Processing..." : "Place Order"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Checkout;
