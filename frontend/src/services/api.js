
const API_BASE_URL = "http://127.0.0.1:8000";

// Fetch all products
export async function getProducts() {
  const response = await fetch(`${API_BASE_URL}/products/`);

  if (!response.ok) {
    throw new Error("Failed to fetch products");
  }

  return response.json();
}

// Fetch one product
export async function getProductById(productId) {
  const response = await fetch(
    `${API_BASE_URL}/products/${productId}`
  );

  if (!response.ok) {
    throw new Error("Failed to fetch product");
  }

  return response.json();
}

// Fetch product variants
export async function getProductVariants(productId) {
  const response = await fetch(
    `${API_BASE_URL}/product-variants/?product_id=${productId}`
  );

  if (!response.ok) {
    throw new Error("Failed to fetch product variants");
  }

  return response.json();
}

// Register customer
export async function registerUser(userData) {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(userData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Registration failed");
  }

  return data;
}

// Login customer
export async function loginUser(email, password) {
  const formData = new URLSearchParams();

  formData.append("username", email);
  formData.append("password", password);

  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: formData,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Login failed");
  }

  localStorage.setItem("access_token", data.access_token);

  return data;
}

// Get logged-in customer
export async function getCurrentUser() {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Please login first");
  }

  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Unable to fetch user profile");
  }

  return response.json();
}



export async function addToCart(variantId, quantity) {
  const token = localStorage.getItem('access_token')

  if (!token) {
    throw new Error('Please login first')
  }

  const response = await fetch(`${API_BASE_URL}/cart/items`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      variant_id: variantId,
      quantity: quantity,
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Failed to add item to cart')
  }

  return data
}

export async function getCartItems() {
  const token = localStorage.getItem('access_token')

  if (!token) {
    throw new Error('Please login first')
  }

  const response = await fetch(`${API_BASE_URL}/cart/items`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Failed to fetch cart')
  }

  return data
}




// Fetch one product variant by ID
export async function getProductVariantById(variantId) {
  const response = await fetch(
    `${API_BASE_URL}/product-variants/${variantId}`
  )

  if (!response.ok) {
    throw new Error('Failed to fetch product variant')
  }

  return response.json()
}




// Update cart item quantity
export async function updateCartItem(itemId, quantity) {
  const token = localStorage.getItem('access_token')

  if (!token) {
    throw new Error('Please login first')
  }

  const response = await fetch(`${API_BASE_URL}/cart/items/${itemId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ quantity }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Failed to update cart quantity')
  }

  return data
}





export async function removeCartItem(itemId) {
  const token = localStorage.getItem('access_token')

  if (!token) {
    throw new Error('Please login first')
  }

  const response = await fetch(`${API_BASE_URL}/cart/items/${itemId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const data = await response.json()
    throw new Error(data.detail || 'Failed to remove cart item')
  }

  return true
}




export async function checkoutOrder(shippingAddress, paymentMethod) {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Please login to continue.");
  }

  const response = await fetch(`${API_BASE_URL}/orders/checkout`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      shipping_address: shippingAddress,
      payment_method: paymentMethod,
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const detail = data.detail;

    const message = Array.isArray(detail)
      ? detail.map((item) => item.msg || JSON.stringify(item)).join(", ")
      : typeof detail === "string"
        ? detail
        : detail
          ? JSON.stringify(detail)
          : "Unable to place your order.";

    throw new Error(message);
  }

  return data;
}



// Process mock online payment
export async function processMockPayment(orderId, result) {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Please login to continue.");
  }

  const response = await fetch(
    `${API_BASE_URL}/payments/${orderId}/mock`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ result }),
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.detail || "Unable to process payment."
    );
  }

  return data;
}






export async function getOrders() {
  const token = localStorage.getItem('access_token')

  if (!token) {
    throw new Error('Please login to view your orders.')
  }

  const response = await fetch(`${API_BASE_URL}/orders/`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.detail || 'Unable to fetch orders.')
  }

  return data
}

export async function getOrderById(orderId) {
  const token = localStorage.getItem('access_token')

  if (!token) {
    throw new Error('Please login to view order details.')
  }

  const response = await fetch(`${API_BASE_URL}/orders/${orderId}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.detail || 'Unable to fetch order details.')
  }

  return data
}






// Admin: Get all customer orders
export async function getAllOrdersAdmin() {
  const token = localStorage.getItem('access_token')

  const response = await fetch(`${API_BASE_URL}/orders/admin/all`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Unable to fetch all orders')
  }

  return data
}

// Admin: Update order status
export async function updateOrderStatus(orderId, orderStatus) {
  const token = localStorage.getItem('access_token')

  const response = await fetch(
    `${API_BASE_URL}/orders/${orderId}/status`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        order_status: orderStatus,
      }),
    }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Unable to update order status')
  }

  return data
}





// Get customer's wishlist
export async function getWishlist() {
  const token = localStorage.getItem('access_token')

  const response = await fetch(`${API_BASE_URL}/wishlist/`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Unable to fetch wishlist')
  }

  return data
}

// Add product to wishlist
export async function addToWishlist(productId) {
  const token = localStorage.getItem('access_token')

  const response = await fetch(`${API_BASE_URL}/wishlist/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      product_id: productId,
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Unable to add product to wishlist')
  }

  return data
}

// Remove wishlist item
export async function removeFromWishlist(wishlistId) {
  const token = localStorage.getItem('access_token')

  const response = await fetch(
    `${API_BASE_URL}/wishlist/${wishlistId}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    let message = 'Unable to remove wishlist item'

    try {
      const data = await response.json()
      message = data.detail || message
    } catch {
      // DELETE may return an empty response.
    }

    throw new Error(message)
  }

  return true
}




// Fetch reviews for a product (public endpoint)
export async function getProductReviews(productId) {
  const response = await fetch(
    `${API_BASE_URL}/reviews/${productId}`
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Unable to fetch product reviews.");
  }

  return data;
}

// Submit a product review (authentication required)
export async function addProductReview(productId, rating, comment) {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Please login to submit a review.");
  }

  const response = await fetch(`${API_BASE_URL}/reviews/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      product_id: productId,
      rating,
      comment,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Unable to submit review.");
  }

  return data;
}




export async function getSizeRecommendation(measurements) {
  const token = localStorage.getItem("access_token");

  if (!token) {
    throw new Error("Please login to get a size recommendation.");
  }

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

  return data;
}
