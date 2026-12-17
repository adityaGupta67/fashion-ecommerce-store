
import { useEffect, useState } from 'react'

import {
  getAllOrdersAdmin,
  updateOrderStatus,
  getProductVariantById,
  getProductById,
} from '../services/api'

import './AdminOrders.css'

function AdminOrders({ onClose, embedded = false }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [updatingOrderId, setUpdatingOrderId] = useState(null)

  // Load all customer orders
  async function loadOrders() {
    try {
      setLoading(true)
      setError('')

      const data = await getAllOrdersAdmin()
      setOrders(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Unable to load orders.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOrders()
  }, [])

  // Format price
  function formatPrice(amount) {
    return `₹${Number(amount).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`
  }

  // Status badge styling
  function getStatusClass(status) {
    const normalized = status?.toLowerCase()

    if (
      normalized === 'delivered' ||
      normalized === 'paid'
    ) {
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

  // Determine next permitted order status
  function getNextStatus(status) {
    const transitions = {
      pending: 'confirmed',
      confirmed: 'shipped',
      shipped: 'delivered',
    }

    return transitions[status?.toLowerCase()] || null
  }

  // Load order details and products
  async function handleViewDetails(order) {
    try {
      setDetailsLoading(true)
      setError('')
      setSelectedOrder(null)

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

  // Update order status
  async function handleUpdateStatus(order) {
    const nextStatus = getNextStatus(order.order_status)

    if (!nextStatus) return

    try {
      setUpdatingOrderId(order.id)
      setError('')
      setSuccess('')

      const updatedOrder = await updateOrderStatus(
        order.id,
        nextStatus
      )

      // Update order list
      setOrders((previousOrders) =>
        previousOrders.map((item) =>
          item.id === order.id
            ? { ...item, ...updatedOrder }
            : item
        )
      )

      // Update selected order details
      setSelectedOrder((previousOrder) =>
        previousOrder?.id === order.id
          ? { ...previousOrder, ...updatedOrder }
          : previousOrder
      )

      setSuccess(
        `Order #${order.id} updated to ${nextStatus}.`
      )
    } catch (err) {
      setError(err.message || 'Unable to update order status.')
    } finally {
      setUpdatingOrderId(null)
    }
  }

  return (
    <div
      className={
        embedded
          ? 'admin-orders-embedded'
          : 'admin-orders-overlay'
      }
    >
      <div className="admin-orders-panel">

        {/* Header */}
        <div className="admin-orders-header">
          <div>
            <h2>Order Management</h2>
            <p>Manage and track customer orders.</p>
          </div>

          {!embedded && (
            <button
              className="btn-close"
              onClick={onClose}
              aria-label="Close admin orders"
            />
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="alert alert-danger">
            {error}
          </div>
        )}

        {/* Success */}
        {success && (
          <div className="alert alert-success">
            {success}
          </div>
        )}

        {/* Orders */}
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border" />
            <p className="mt-3">Loading customer orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-5">
            <i className="bi bi-box-seam display-4 text-muted"></i>
            <h5 className="mt-3">No orders found</h5>
          </div>
        ) : (
          <div className="admin-orders-list">
            {orders.map((order) => {
              const nextStatus = getNextStatus(order.order_status)

              return (
                <div
                  className="admin-order-card"
                  key={order.id}
                >
                  <div className="d-flex justify-content-between align-items-start gap-2">
                    <div>
                      <h5>Order #{order.id}</h5>

                      <small className="text-muted">
                        Customer ID: {order.user_id ?? 'Not provided'}
                      </small>
                    </div>

                    <span
                      className={`order-status ${getStatusClass(order.order_status)}`}
                    >
                      {order.order_status}
                    </span>
                  </div>

                  {/* Order information */}
                  <div className="admin-order-info">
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
                      <small>Total</small>
                      <strong>
                        {formatPrice(order.total_amount)}
                      </strong>
                    </div>
                  </div>

                  {/* Admin actions */}
                  <div className="admin-order-actions">
                    <button
                      className="btn btn-outline-dark btn-sm"
                      onClick={() => handleViewDetails(order)}
                      disabled={
                        detailsLoading ||
                        updatingOrderId !== null
                      }
                    >
                      {detailsLoading
                        ? 'Loading...'
                        : 'View details'}
                    </button>

                    {nextStatus && (
                      <button
                        className="btn btn-dark btn-sm"
                        onClick={() => handleUpdateStatus(order)}
                        disabled={updatingOrderId !== null}
                      >
                        {updatingOrderId === order.id
                          ? 'Updating...'
                          : `Mark as ${nextStatus}`}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Selected order details */}
        {selectedOrder && (
          <div className="admin-order-details">

            <div className="d-flex justify-content-between align-items-center mb-3">
              <h4>Order #{selectedOrder.id}</h4>

              <button
                className="btn-close"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order details"
              />
            </div>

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

            <hr />

            {/* Products */}
            <h5 className="mb-3">Purchased products</h5>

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
                  className="admin-order-product-image"
                />

                <div>
                  <h6>{item.product.name}</h6>

                  <small className="text-muted d-block">
                    Size: {item.variant.size}
                  </small>

                  <small className="text-muted d-block">
                    Colour: {item.variant.color}
                  </small>

                  <small className="text-muted d-block">
                    Quantity: {item.quantity}
                  </small>

                  <strong>
                    {formatPrice(item.unit_price)}
                  </strong>
                </div>
              </div>
            ))}

            {/* Total */}
            <div className="d-flex justify-content-between mt-4">
              <strong>Order total</strong>
              <strong>
                {formatPrice(selectedOrder.total_amount)}
              </strong>
            </div>
          </div>
        )}

        {/* Refresh */}
        <div className="text-end mt-4">
          <button
            className="btn btn-outline-secondary btn-sm"
            onClick={loadOrders}
            disabled={loading || updatingOrderId !== null}
          >
            <i className="bi bi-arrow-clockwise me-1"></i>
            Refresh orders
          </button>
        </div>

      </div>
    </div>
  )
}

export default AdminOrders
