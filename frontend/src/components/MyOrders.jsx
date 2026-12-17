
import { useEffect, useState } from 'react'

import {
  getOrders,
  getOrderById,
  getProductVariantById,
  getProductById,
} from '../services/api'

import './MyOrders.css'

function MyOrders({ onClose }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [detailsLoading, setDetailsLoading] = useState(false)

  // Load customer orders
  useEffect(() => {
    async function loadOrders() {
      try {
        setLoading(true)
        setError('')

        const data = await getOrders()
        setOrders(Array.isArray(data) ? data : data.items || [])
      } catch (err) {
        setError(err.message || 'Unable to load your orders.')
      } finally {
        setLoading(false)
      }
    }

    loadOrders()
  }, [])

  // Get current tracking step
  function getTrackingStep(status) {
    const steps = ['pending', 'confirmed', 'shipped', 'delivered']
    return steps.indexOf(status?.toLowerCase())
  }

  // Load order details and associated products
  async function handleViewDetails(orderId) {
    try {
      setDetailsLoading(true)
      setError('')
      setSelectedOrder(null)

      const order = await getOrderById(orderId)

      const detailedItems = await Promise.all(
        (order.items || []).map(async (item) => {
          const variant = await getProductVariantById(item.variant_id)
          const product = await getProductById(variant.product_id)

          return {
            ...item,
            variant,
            product,
          }
        })
      )

      setSelectedOrder({
        ...order,
        items: detailedItems,
      })
    } catch (err) {
      setError(err.message || 'Unable to load order details.')
    } finally {
      setDetailsLoading(false)
    }
  }

  function formatDate(date) {
    if (!date) return 'Date unavailable'

    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  function formatPrice(amount) {
    return `₹${Number(amount).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`
  }

  function getStatusClass(status) {
    const normalized = status?.toLowerCase()

    if (normalized === 'delivered' || normalized === 'paid') {
      return 'status-success'
    }

    if (
      normalized === 'cancelled' ||
      normalized === 'failed'
    ) {
      return 'status-danger'
    }

    return 'status-pending'
  }

  return (
    <div className="orders-overlay">
      <div className="orders-panel">

        {/* Header */}
        <div className="orders-header">
          <div>
            <h2>My Orders</h2>
            <p>Track and manage your purchases.</p>
          </div>

          <button
            className="btn-close"
            onClick={onClose}
            aria-label="Close orders"
          />
        </div>

        {/* Loading */}
        {loading && (
          <div className="text-center py-5">
            <div className="spinner-border" />
            <p className="mt-3">Loading your orders...</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="alert alert-danger">
            {error}
          </div>
        )}

        {/* Empty orders */}
        {!loading && !error && orders.length === 0 && (
          <div className="text-center py-5">
            <i className="bi bi-box-seam display-4 text-muted"></i>
            <h5 className="mt-3">No orders yet</h5>
            <p className="text-muted">
              Your purchases will appear here.
            </p>
          </div>
        )}

        {/* Orders list */}
        {!loading && orders.length > 0 && (
          <div className="orders-list">
            {orders.map((order) => (
              <div className="order-card" key={order.id}>

                <div className="d-flex justify-content-between align-items-start gap-2">
                  <div>
                    <h5>Order #{order.id}</h5>

                    <small className="text-muted">
                      {formatDate(order.created_at)}
                    </small>
                  </div>

                  <span
                    className={`order-status ${getStatusClass(order.order_status)}`}
                  >
                    {order.order_status}
                  </span>
                </div>

                <div className="order-card-info">
                  <div>
                    <small>Payment</small>
                    <strong>{order.payment_method}</strong>
                  </div>

                  <div>
                    <small>Payment status</small>
                    <strong className={getStatusClass(order.payment_status)}>
                      {order.payment_status}
                    </strong>
                  </div>

                  <div>
                    <small>Total amount</small>
                    <strong>{formatPrice(order.total_amount)}</strong>
                  </div>
                </div>

                <button
                  className="btn btn-outline-dark btn-sm w-100 mt-3"
                  onClick={() => handleViewDetails(order.id)}
                  disabled={detailsLoading}
                >
                  {detailsLoading
                    ? 'Loading details...'
                    : 'View order details'}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Detailed order */}
        {selectedOrder && (
          <div className="order-details">

            <div className="d-flex justify-content-between align-items-center mb-3">
              <h4>Order #{selectedOrder.id}</h4>

              <button
                className="btn-close"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close details"
              />
            </div>

            {/* Order information */}
            <div className="mb-3">
              <p>
                <strong>Order status:</strong>{' '}
                <span className={getStatusClass(selectedOrder.order_status)}>
                  {selectedOrder.order_status}
                </span>
              </p>

              <p>
                <strong>Payment method:</strong>{' '}
                {selectedOrder.payment_method}
              </p>

              <p>
                <strong>Payment status:</strong>{' '}
                {selectedOrder.payment_status}
              </p>

              <p>
                <strong>Shipping address:</strong>
                <br />
                {selectedOrder.shipping_address}
              </p>
            </div>

            {/* Order Tracking */}
            <div className="order-tracking mt-4 mb-4">
              <h5 className="mb-4">Delivery Tracking</h5>

              {selectedOrder.order_status?.toLowerCase() === 'cancelled' ? (
                <div className="tracking-cancelled">
                  <i className="bi bi-x-circle-fill"></i>
                  <div>
                    <strong>Order Cancelled</strong>
                    <p>Your order has been cancelled.</p>
                  </div>
                </div>
              ) : (
                <div className="tracking-timeline">
                  {[
                    'Order Placed',
                    'Confirmed',
                    'Shipped',
                    'Delivered',
                  ].map((step, index) => {
                    const currentStep = getTrackingStep(
                      selectedOrder.order_status
                    )

                    const completed = index <= currentStep

                    return (
                      <div
                        className={`tracking-step ${completed ? 'completed' : ''}`}
                        key={step}
                      >
                        <div className="tracking-marker">
                          {completed ? (
                            <i className="bi bi-check-lg"></i>
                          ) : (
                            index + 1
                          )}
                        </div>

                        <div className="tracking-content">
                          <strong>{step}</strong>
                          <small>
                            {completed ? 'Completed' : 'Awaiting update'}
                          </small>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <hr />

            {/* Purchased products */}
            <h5 className="mb-3">Items in this order</h5>

            {selectedOrder.items.map((item) => (
              <div
                className="d-flex gap-3 align-items-center border-bottom py-3"
                key={item.id}
              >
                <img
                  src={
                    item.product.image_url ||
                    'https://placehold.co/120x140?text=No+Image'
                  }
                  alt={item.product.name}
                  style={{
                    width: '85px',
                    height: '100px',
                    objectFit: 'cover',
                    borderRadius: '8px',
                  }}
                />

                <div className="flex-grow-1">
                  <h6 className="mb-1">
                    {item.product.name}
                  </h6>

                  <small className="text-muted d-block">
                    Size: {item.variant.size}
                  </small>

                  <small className="text-muted d-block">
                    Colour: {item.variant.color}
                  </small>

                  <small className="text-muted d-block">
                    Quantity: {item.quantity}
                  </small>

                  <strong className="d-block mt-2">
                    {formatPrice(item.unit_price)}
                  </strong>
                </div>
              </div>
            ))}

            {/* Total */}
            <div className="d-flex justify-content-between mt-4">
              <strong>Order Total</strong>
              <strong>
                {formatPrice(selectedOrder.total_amount)}
              </strong>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

export default MyOrders
