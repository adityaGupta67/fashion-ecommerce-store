
import { useEffect, useState } from 'react'

import {
  getCartItems,
  getProductVariantById,
  getProductById,
  updateCartItem,
  removeCartItem,
} from '../services/api'

import './Cart.css'

function Cart({ onClose, onCheckout }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingItemId, setUpdatingItemId] = useState(null)
  const [removingItemId, setRemovingItemId] = useState(null)

  // Fetch cart with product details
  async function loadCart() {
    try {
      setLoading(true)
      setError('')

      const cartData = await getCartItems()

      const detailedItems = await Promise.all(
        cartData.map(async (item) => {
          const variant = await getProductVariantById(item.variant_id)
          const product = await getProductById(variant.product_id)

          return {
            ...item,
            variant,
            product,
          }
        })
      )

      setItems(detailedItems)
    } catch (err) {
      setError(err.message || 'Unable to load cart')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCart()
  }, [])

  // Update quantity
  async function handleQuantityChange(item, newQuantity) {
    if (newQuantity < 1) return

    if (newQuantity > item.variant.stock_quantity) {
      setError(
        `Only ${item.variant.stock_quantity} units are available for ${item.product.name}.`
      )
      return
    }

    try {
      setUpdatingItemId(item.id)
      setError('')

      const updatedItem = await updateCartItem(item.id, newQuantity)

      setItems((previousItems) =>
        previousItems.map((currentItem) =>
          currentItem.id === item.id
            ? { ...currentItem, ...updatedItem, quantity: newQuantity }
            : currentItem
        )
      )
    } catch (err) {
      setError(err.message || 'Unable to update quantity')
    } finally {
      setUpdatingItemId(null)
    }
  }

  // Remove cart item
  async function handleRemoveItem(itemId) {
    try {
      setRemovingItemId(itemId)
      setError('')

      await removeCartItem(itemId)

      setItems((previousItems) =>
        previousItems.filter((item) => item.id !== itemId)
      )
    } catch (err) {
      setError(err.message || 'Unable to remove item')
    } finally {
      setRemovingItemId(null)
    }
  }

  // Calculate totals
  const totalQuantity = items.reduce(
    (total, item) => total + item.quantity,
    0
  )

  const subtotal = items.reduce(
    (total, item) =>
      total + Number(item.product.price) * item.quantity,
    0
  )

  return (
    <div className="cart-overlay">
      <div className="cart-panel">

        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h3 className="mb-1">Your Shopping Bag</h3>
            <small className="text-muted">
              {totalQuantity} items
            </small>
          </div>

          <button
            className="btn-close"
            onClick={onClose}
            aria-label="Close cart"
          />
        </div>

        {/* Loading */}
        {loading && (
          <div className="text-center py-5">
            <div className="spinner-border" role="status" />
            <p className="mt-3">Loading your cart...</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="alert alert-danger">
            {error}
          </div>
        )}

        {/* Empty cart */}
        {!loading && items.length === 0 && (
          <div className="text-center py-5">
            <i className="bi bi-bag fs-1 text-muted"></i>
            <h5 className="mt-3">Your cart is empty</h5>
            <p className="text-muted">
              Add some products to get started.
            </p>
          </div>
        )}

        {/* Cart items */}
        {!loading && items.length > 0 && (
          <>
            <div className="cart-items">
              {items.map((item) => (
                <div
                  className="cart-item d-flex gap-3 py-3 border-bottom"
                  key={item.id}
                >
                  <img
                    src={
                      item.product.image_url ||
                      'https://placehold.co/150x180?text=No+Image'
                    }
                    alt={item.product.name}
                    className="cart-product-image"
                  />

                  <div className="flex-grow-1">
                    <h6 className="mb-1">
                      {item.product.name}
                    </h6>

                    <p className="text-muted small mb-1">
                      Size: {item.variant.size}
                    </p>

                    <p className="text-muted small mb-2">
                      Colour: {item.variant.color}
                    </p>

                    <strong>
                      ₹{Number(item.product.price).toLocaleString('en-IN')}
                    </strong>

                    {/* Quantity controls */}
                    <div className="d-flex align-items-center gap-2 mt-3">
                      <button
                        className="btn btn-outline-dark btn-sm"
                        disabled={
                          item.quantity <= 1 ||
                          updatingItemId === item.id ||
                          removingItemId === item.id
                        }
                        onClick={() =>
                          handleQuantityChange(item, item.quantity - 1)
                        }
                      >
                        <i className="bi bi-dash"></i>
                      </button>

                      <span className="fw-semibold">
                        {updatingItemId === item.id
                          ? '...'
                          : item.quantity}
                      </span>

                      <button
                        className="btn btn-outline-dark btn-sm"
                        disabled={
                          item.quantity >= item.variant.stock_quantity ||
                          updatingItemId === item.id ||
                          removingItemId === item.id
                        }
                        onClick={() =>
                          handleQuantityChange(item, item.quantity + 1)
                        }
                      >
                        <i className="bi bi-plus"></i>
                      </button>
                    </div>

                    {/* Remove Button */}
                    <button
                      type="button"
                      className="cart-remove-btn"
                      disabled={
                        removingItemId === item.id ||
                        updatingItemId === item.id
                      }
                      onClick={() => handleRemoveItem(item.id)}
                    >
                      {removingItemId === item.id ? (
                        <>
                          <span className="spinner-border spinner-border-sm"></span>
                          <span>Removing</span>
                        </>
                      ) : (
                        <>
                          <i className="bi bi-trash3"></i>
                          <span>Remove item</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Cart Summary */}
            <div className="cart-summary mt-4">
              <div className="d-flex justify-content-between mb-2">
                <span>Total quantity</span>
                <strong>{totalQuantity}</strong>
              </div>

              <div className="d-flex justify-content-between mb-3">
                <span>Subtotal</span>
                <strong>
                  ₹{subtotal.toLocaleString('en-IN', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </strong>
              </div>

              <button
                type="button"
                className="btn btn-dark w-100"
                disabled={loading || items.length === 0}
                onClick={onCheckout}
              >
                Proceed to Checkout
                <i className="bi bi-arrow-right ms-2"></i>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default Cart
