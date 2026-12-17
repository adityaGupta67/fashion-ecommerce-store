import { useEffect, useState } from 'react'
import './App.css'

import Auth from './components/Auth'
import ProductDetails from './components/ProductDetails'
import Cart from './components/Cart'
import Checkout from './components/Checkout'
import MyOrders from './components/MyOrders'
import AdminOrders from './components/AdminOrders'
import Wishlist from "./components/Wishlist";

import {
  getProducts,
  getCurrentUser,
  addToCart,
  getCartItems,
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} from './services/api'

const categories = [
  {
    id: 2,
    name: 'Men',
    image: 'https://images.unsplash.com/photo-1516257984-b1b4d707412e?w=600',
  },
  {
    id: 5,
    name: 'Women',
    image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=600',
  },
  {
    id: 6,
    name: 'Accessories',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600',
  },
]

function App() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [showAuth, setShowAuth] = useState(false)
  const [currentUser, setCurrentUser] = useState(null)
  const [authChecking, setAuthChecking] = useState(true)

  const [selectedProductId, setSelectedProductId] = useState(null)
  const [showCart, setShowCart] = useState(false)
  const [showCheckout, setShowCheckout] = useState(false)
  const [showOrders, setShowOrders] = useState(false)

  const [cartItems, setCartItems] = useState([])
  const [wishlistItems, setWishlistItems] = useState([])
  const [wishlistLoading, setWishlistLoading] = useState(false)
  const [showWishlist, setShowWishlist] = useState(false)
  const [selectedCategoryId, setSelectedCategoryId] = useState(null)

  // Load products
  useEffect(() => {
    async function loadProducts() {
      try {
        setLoading(true)
        const data = await getProducts()
        setProducts(data)
      } catch (err) {
        setError(err.message || 'Unable to load products.')
      } finally {
        setLoading(false)
      }
    }

    loadProducts()
  }, [])

  // Check existing login session
  useEffect(() => {
    async function checkLogin() {
      const token = localStorage.getItem('access_token')

      if (!token) {
        setAuthChecking(false)
        return
      }

      try {
        const user = await getCurrentUser()
        setCurrentUser(user)
      } catch {
        localStorage.removeItem('access_token')
        setCurrentUser(null)
      } finally {
        setAuthChecking(false)
      }
    }

    checkLogin()
  }, [])

  // Load cart
  async function loadCart() {
    const token = localStorage.getItem('access_token')

    if (!token || !currentUser || currentUser.role !== 'customer') {
      setCartItems([])
      return
    }

    try {
      const data = await getCartItems()
      setCartItems(data)
    } catch (err) {
      console.error('Failed to load cart:', err)
    }
  }

  // Load wishlist
  async function loadWishlist() {
    if (!currentUser || currentUser.role !== 'customer') {
      setWishlistItems([])
      return
    }

    try {
      setWishlistLoading(true)

      const data = await getWishlist()
      setWishlistItems(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Failed to load wishlist:', err)
    } finally {
      setWishlistLoading(false)
    }
  }

  // Load cart and wishlist when customer logs in
  useEffect(() => {
    if (currentUser?.role === 'customer') {
      loadCart()
      loadWishlist()
    } else {
      setCartItems([])
      setWishlistItems([])
    }
  }, [currentUser])

  // Logout
  function handleLogout() {
    localStorage.removeItem('access_token')

    setCurrentUser(null)
    setCartItems([])
    setWishlistItems([])

    setShowAuth(false)
    setShowCart(false)
    setShowCheckout(false)
    setShowOrders(false)
    setShowWishlist(false)
    setSelectedProductId(null)
  }

  // Successful login
  function handleLogin(user) {
    setCurrentUser(user)
    setShowAuth(false)
  }

  // Add product to cart
  async function handleAddToCart(variantId, quantity) {
    if (!currentUser) {
      setSelectedProductId(null)
      setShowAuth(true)
      return
    }

    if (currentUser.role !== 'customer') {
      alert('Only customers can add products to the cart.')
      return
    }

    try {
      await addToCart(variantId, quantity)
      await loadCart()

      alert('Product added to cart successfully!')
      setSelectedProductId(null)
    } catch (err) {
      alert(err.message || 'Unable to add product to cart')
    }
  }

  // Add or remove product from wishlist
  async function handleToggleWishlist(productId) {
    if (!currentUser) {
      setShowAuth(true)
      return
    }

    if (currentUser.role !== 'customer') {
      return
    }

    const existingItem = wishlistItems.find(
      (item) => item.product_id === productId
    )

    try {
      setError('')

      if (existingItem) {
        await removeFromWishlist(existingItem.id)

        setWishlistItems((previousItems) =>
          previousItems.filter(
            (item) => item.id !== existingItem.id
          )
        )
      } else {
        const newItem = await addToWishlist(productId)

        setWishlistItems((previousItems) => [
          ...previousItems,
          newItem,
        ])
      }
    } catch (err) {
      alert(err.message || 'Unable to update wishlist.')
    }
  }

  // Successful order placement
  async function handleOrderPlaced(order) {
    setShowCheckout(false)
    setShowCart(false)

    await loadCart()

    alert(`Order #${order.id} placed successfully!`)
  }

  // Calculate cart quantity
  const cartCount = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  )

  // Keep category IDs numeric so API string IDs and MySQL integer IDs match.
function handleCategorySelect(categoryId) {
  setSelectedCategoryId(
    categoryId === null ? null : Number(categoryId)
  )
}

const selectedCategory =
  selectedCategoryId === null
    ? null
    : categories.find(
        (category) => Number(category.id) === Number(selectedCategoryId)
      )

const filteredProducts =
  selectedCategoryId === null
    ? products
    : products.filter(
        (product) =>
          Number(product.category_id) === Number(selectedCategoryId)
      )

  // Wait for existing login session
  if (authChecking) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100">
        <div className="text-center">
          <div className="spinner-border" />
          <p className="mt-3">Checking your session...</p>
        </div>
      </div>
    )
  }

  // ADMIN DASHBOARD
  if (currentUser?.role === 'admin') {
    return (
      <div className="admin-dashboard">
        <nav className="navbar bg-white border-bottom px-4 py-3">
          <div className="container-fluid">
            <span className="navbar-brand fw-bold fs-4">
              STYLE<span className="brand-accent">HUB.</span>
              <span className="badge bg-dark ms-2">ADMIN</span>
            </span>

            <div className="d-flex align-items-center gap-3">
              <span className="small fw-semibold">
                {currentUser.full_name}
              </span>

              <button
                className="btn btn-outline-dark btn-sm"
                onClick={handleLogout}
              >
                <i className="bi bi-box-arrow-right me-2"></i>
                Logout
              </button>
            </div>
          </div>
        </nav>

        <main className="container-fluid py-4">
          <h2 className="mb-1">Admin Dashboard</h2>

          <p className="text-muted mb-4">
            Manage customer orders and track deliveries.
          </p>

          <AdminOrders embedded />
        </main>
      </div>
    )
  }

  // CUSTOMER STOREFRONT
  return (
    <>
      {/* Announcement */}
      <div className="announcement">
        Free shipping on orders above ₹999
      </div>

      {/* Navigation */}
      <nav className="navbar navbar-expand-lg bg-white sticky-top border-bottom">
        <div className="container py-2">
          <a className="navbar-brand fw-bold fs-3" href="#home">
            STYLE<span className="brand-accent">HUB.</span>
          </a>

          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#mainNavbar"
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon"></span>
          </button>

          <div className="collapse navbar-collapse" id="mainNavbar">
            <ul className="navbar-nav mx-auto gap-lg-4">
              <li className="nav-item">
                <a
                  className="nav-link"
                  href="#home"
                  onClick={() => handleCategorySelect(null)}
                >
                  Home
                </a>
              </li>

              <li className="nav-item">
                <a className="nav-link" href="#categories">
                  Categories
                </a>
              </li>

              <li className="nav-item">
                <a className="nav-link" href="#products">
                  Shop
                </a>
              </li>

              {currentUser?.role === 'customer' && (
                <li className="nav-item">
                  <button
                    type="button"
                    className="nav-link btn btn-link text-decoration-none"
                    onClick={() => setShowOrders(true)}
                  >
                    My Orders
                  </button>
                </li>
              )}
              {currentUser?.role === 'customer' && (
                <li className="nav-item">
                  <button
                    type="button"
                    className="nav-link btn btn-link text-decoration-none"
                    onClick={() => setShowWishlist(true)}
                  >
                    <i className="bi bi-heart me-1"></i>
                    My Wishlist
                  </button>
                </li>
              )}
            </ul>

            <div className="d-flex align-items-center gap-3">
              <button className="icon-button" aria-label="Search">
                <i className="bi bi-search"></i>
              </button>

              {currentUser ? (
                <div className="d-flex align-items-center gap-2">
                  <span className="small fw-semibold">
                    {currentUser.full_name}
                  </span>

                  <button
                    className="icon-button"
                    aria-label="Logout"
                    title="Logout"
                    onClick={handleLogout}
                  >
                    <i className="bi bi-box-arrow-right"></i>
                  </button>
                </div>
              ) : (
                <button
                  className="icon-button"
                  aria-label="Account"
                  title="Login / Register"
                  onClick={() => setShowAuth(true)}
                >
                  <i className="bi bi-person"></i>
                </button>
              )}

              {currentUser?.role === 'customer' && (
                <button
                  className="icon-button position-relative"
                  aria-label="Cart"
                  onClick={() => setShowCart(true)}
                >
                  <i className="bi bi-bag"></i>
                  <span className="cart-count">{cartCount}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </nav>

      {showWishlist ? (
        <Wishlist
          onClose={() => setShowWishlist(false)}
          onOpenProduct={(productId) => {
            setShowWishlist(false)
            setSelectedProductId(productId)
          }}
        />
      ) : (
      <main>
        {/* Hero Section */}
        <section className="hero-section" id="home">
          <div className="container">
            <div className="row align-items-center min-vh-75">
              <div className="col-lg-6 hero-content">
                <span className="eyebrow">NEW COLLECTION 2026</span>

                <h1>
                  Wear your style.
                  <br />
                  Own your story.
                </h1>

                <p>
                  Discover thoughtfully selected fashion for every
                  moment, every mood and every version of you.
                </p>

                <a href="#products" className="btn btn-dark btn-lg px-4">
                  Shop collection
                  <i className="bi bi-arrow-right ms-2"></i>
                </a>
              </div>

              <div className="col-lg-6">
                <img
                  className="hero-image"
                  src="https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1000"
                  alt="Fashion collection"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Categories */}
        <section className="container section-spacing" id="categories">
          <div className="section-heading">
            <span className="eyebrow">EXPLORE OUR COLLECTION</span>
            <h2>Shop by category</h2>
          </div>

          <div className="row g-4">
            {categories.map((category) => (
              <div className="col-md-4" key={category.id}>
                <button
                  type="button"
                  className="category-card border-0 p-0 w-100 text-start"
                  onClick={() => {
                    handleCategorySelect(category.id)
                    document.getElementById('products')?.scrollIntoView({
                      behavior: 'smooth',
                    })
                  }}
                >
                  <img src={category.image} alt={category.name} />

                  <div className="category-overlay">
                    <h3>{category.name}</h3>

                    <span>
                      Explore collection
                      <i className="bi bi-arrow-right"></i>
                    </span>
                  </div>
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Products */}
        <section className="container section-spacing" id="products">
          <div className="section-heading">
            <span className="eyebrow">HANDPICKED FOR YOU</span>
<h2>
              {selectedCategory
                ? `${selectedCategory.name} Collection`
                : 'Featured Products'}
            </h2>
            <p>
              {selectedCategory
                ? `Explore our ${selectedCategory.name.toLowerCase()} collection.`
                : 'Find your next favourite piece.'}
            </p>
          </div>

          <div className="d-flex flex-wrap gap-2 mb-4">
            <button
              type="button"
              className={`btn btn-sm ${
                selectedCategoryId === null ? 'btn-dark' : 'btn-outline-dark'
              }`}
              onClick={() => handleCategorySelect(null)}
            >
              All Products
            </button>

            {categories.map((category) => (
              <button
                type="button"
                key={category.id}
                className={`btn btn-sm ${
                  selectedCategoryId === category.id
                    ? 'btn-dark'
                    : 'btn-outline-dark'
                }`}
                onClick={() => handleCategorySelect(category.id)}
              >
                {category.name}
              </button>
            ))}
          </div>

          {loading && (
            <p className="text-center py-4">
              Loading products...
            </p>
          )}

          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}

          {!loading && !error && filteredProducts.length === 0 && (
            <p className="text-center py-4">
              {selectedCategory
                ? `No products available in ${selectedCategory.name} yet.`
                : 'No products available.'}
            </p>
          )}

          {!loading && !error && filteredProducts.length > 0 && (
            <div className="row g-4">
              {filteredProducts.map((product) => {
                const isWishlisted = wishlistItems.some(
                  (item) => item.product_id === product.id
                )

                return (
                  <div className="col-6 col-lg-3" key={product.id}>
                    <div className="product-card h-100 d-flex flex-column">
                      <div className="product-image-wrapper">
                        <img
                          src={
                            product.image_url ||
                            'https://placehold.co/600x700?text=No+Image'
                          }
                          alt={product.name}
                        />

                        {/* Wishlist Button */}
                        <button
                          className="wishlist-button"
                          aria-label={
                            isWishlisted
                              ? 'Remove from wishlist'
                              : 'Add to wishlist'
                          }
                          title={
                            isWishlisted
                              ? 'Remove from wishlist'
                              : 'Add to wishlist'
                          }
                          onClick={() => handleToggleWishlist(product.id)}
                          disabled={wishlistLoading}
                        >
                          <i
                            className={
                              isWishlisted
                                ? 'bi bi-heart-fill text-danger'
                                : 'bi bi-heart'
                            }
                          ></i>
                        </button>
                      </div>

                      <div className="product-info d-flex flex-column flex-grow-1">
                        <span>
                          {categories.find(
                            (category) => category.id === Number(product.category_id)
                          )?.name || 'Other'}
                        </span>

                        <h5>{product.name}</h5>

                        <p style={{ minHeight: '48px' }}>
                          {product.description}
                        </p>

                        <strong>
                          ₹{Number(product.price).toLocaleString('en-IN')}
                        </strong>

                        <small className="d-block mt-2">
                          {product.stock_quantity > 0
                            ? `${product.stock_quantity} in stock`
                            : 'Out of stock'}
                        </small>

                        <button
                          className="btn btn-outline-dark btn-sm w-100 mt-auto"
                          disabled={product.stock_quantity <= 0}
                          onClick={() => setSelectedProductId(product.id)}
                        >
                          View product
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </main>
      )}

      {/* Footer */}
      <footer className="footer">
        <div className="container text-center">
          <h3>
            STYLE<span className="brand-accent">HUB.</span>
          </h3>

          <p>Find your style. Make it yours.</p>

          <small>© 2026 STYLEHUB. All rights reserved.</small>
        </div>
      </footer>

      {/* Login / Registration */}
      {showAuth && (
        <Auth
          onClose={() => setShowAuth(false)}
          onLogin={handleLogin}
        />
      )}

      {/* Product Details */}
      {selectedProductId !== null && (
        <ProductDetails
          productId={selectedProductId}
          onClose={() => setSelectedProductId(null)}
          onAddToCart={handleAddToCart}
        />
      )}

      {/* Shopping Cart */}
      {showCart && (
        <Cart
          onClose={() => setShowCart(false)}
          onCheckout={() => {
            setShowCart(false)
            setShowCheckout(true)
          }}
        />
      )}

      {/* Checkout */}
      {showCheckout && (
        <Checkout
          onClose={() => setShowCheckout(false)}
          onOrderPlaced={handleOrderPlaced}
        />
      )}

      {/* Customer Orders */}
      {showOrders && (
        <MyOrders onClose={() => setShowOrders(false)} />
      )}
    </>
  )
}

export default App
