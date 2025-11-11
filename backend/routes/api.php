<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\OtpController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\GoogleAuthController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\AddressController;
use App\Http\Controllers\CartController;
use App\Http\Controllers\CheckoutController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\WishlistController;
use App\Http\Controllers\ReviewController;
use App\Http\Controllers\ShippingOptionController;
use App\Support\Regions;
use App\Http\Controllers\AdminAuthController;
use App\Http\Controllers\AdminOrderController;

Route::post('/otp/request', [OtpController::class, 'requestOtp']);
Route::post('/otp/verify', [OtpController::class, 'verifyOtp']);

// Google OAuth scaffolding (requires credentials & Socialite setup)
Route::get('/auth/google/redirect', [GoogleAuthController::class, 'redirect']);
Route::get('/auth/google/callback', [GoogleAuthController::class, 'callback']);

// Auth with OTP flow
Route::post('/auth/register', [AuthController::class, 'register']);
Route::post('/auth/register/request', [AuthController::class, 'registerRequest']);
Route::post('/auth/register/verify', [AuthController::class, 'verifyRegister']);
Route::post('/auth/phone/request', [AuthController::class, 'phoneRequest']);
Route::post('/auth/phone/verify', [AuthController::class, 'phoneVerify']);
Route::post('/auth/login', [AuthController::class, 'login']);
Route::post('/auth/login/request', [AuthController::class, 'loginRequest']);
Route::post('/auth/login/verify', [AuthController::class, 'verifyLogin']);
// Forgot password via OTP
Route::post('/auth/forgot/request', [AuthController::class, 'forgotRequest']);
Route::post('/auth/forgot/verify', [AuthController::class, 'forgotVerify']);

// Google via ID Token (GSI) - backend verifies and issues our token
Route::post('/auth/google/idtoken', [GoogleAuthController::class, 'idToken']);
Route::post('/auth/google/request', [GoogleAuthController::class, 'requestOtp']);
Route::post('/auth/google/verify', [GoogleAuthController::class, 'verifyOtp']);
// Public auth config (e.g. Google client id)
Route::get('/auth/config', [AuthController::class, 'config']);

// Authenticated user endpoints
Route::middleware('auth.token')->group(function () {
	Route::get('/auth/me', [AuthController::class, 'me']);
	Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::put('/auth/profile', [AuthController::class, 'updateProfile']);

	// Addresses
	Route::get('/addresses', [AddressController::class, 'index']);
	Route::post('/addresses', [AddressController::class, 'store']);
	Route::put('/addresses/{address}', [AddressController::class, 'update']);
	Route::delete('/addresses/{address}', [AddressController::class, 'destroy']);

	// Orders
	Route::get('/orders', [OrderController::class, 'index']);
	Route::get('/orders/{order}', [OrderController::class, 'show']);
	Route::post('/orders/{order}/payment-status', [OrderController::class, 'updatePaymentStatus']);
	Route::post('/orders/{order}/complete', [OrderController::class, 'complete']);
	Route::post('/orders/{order}/initiate-payment', [OrderController::class, 'initiatePayment']);

	// Wishlist
	Route::get('/wishlist', [WishlistController::class, 'index']);
	Route::post('/wishlist', [WishlistController::class, 'store']);
	Route::delete('/wishlist/{product}', [WishlistController::class, 'destroy']);

	// Reviews (create)
	Route::post('/products/{slug}/reviews', [ReviewController::class, 'storeForProduct']);
	Route::get('/products/{slug}/reviews/purchase-status', [ReviewController::class, 'purchaseStatus']);
});

// Catalog endpoints (public)
Route::get('/catalog', [ProductController::class, 'catalog']);
Route::get('/products/{slug}', [ProductController::class, 'show']);
Route::get('/products/{slug}/stock', [ProductController::class, 'stock']);
Route::get('/products/{slug}/reviews', [ReviewController::class, 'indexByProduct']);

// Cart endpoints: all require auth now (prevent guest empty mismatch during checkout)
Route::middleware('auth.token')->group(function () {
	Route::get('/cart', [CartController::class, 'show']);
	Route::post('/cart/items', [CartController::class, 'addItem']);
	Route::put('/cart/items/{item}', [CartController::class, 'updateItem']);
	Route::delete('/cart/items/{item}', [CartController::class, 'removeItem']);
	Route::post('/cart/apply-coupon', [CartController::class, 'applyCoupon']);
});

// Checkout (needs auth token to resolve user)
Route::middleware('auth.token')->post('/checkout', [CheckoutController::class, 'checkout']);
// Direct single-product checkout (Buy Now)
Route::middleware('auth.token')->post('/checkout/direct', [CheckoutController::class, 'directCheckout']);

// Payments simulate endpoint (dev/sandbox)
Route::middleware('auth.token')->post('/payments/simulate/{order}', [CheckoutController::class, 'simulatePaid']);

// Shipping options (needs cart context -> require token to compute percentages)
Route::middleware('auth.token')->get('/shipping/options', [ShippingOptionController::class, 'index']);

// Locations (public) - provinces and cities
Route::get('/locations/provinces', function(){
	return response()->json(['provinces' => \App\Support\Regions::provinces()]);
});
Route::get('/locations/provinces/{province}/cities', function(string $province){
	return response()->json(['cities' => \App\Support\Regions::cities($province)]);
});

// Admin authentication (separate from user)
Route::prefix('admin')->group(function() {
	Route::post('/login', [AdminAuthController::class, 'login']);
	Route::middleware('auth.admin.token')->group(function() {
		Route::get('/me', [AdminAuthController::class, 'me']);
		Route::post('/logout', [AdminAuthController::class, 'logout']);
		// Orders management
		Route::get('/orders', [AdminOrderController::class, 'index']);
		Route::get('/orders/{order}', [AdminOrderController::class, 'show']);
		Route::post('/orders/{order}/payment-status', [AdminOrderController::class, 'updatePaymentStatus']);
		Route::post('/orders/{order}/deliver', [AdminOrderController::class, 'deliver']);
		// Optional: payment events timeline
		Route::get('/orders/{order}/events', function(\App\Models\Order $order) {
			$events = \App\Models\OrderPaymentEvent::where('order_id', $order->id)
				->with('admin')
				->orderByDesc('id')
				->get()
				->map(function($e){
					return [
						'id' => $e->id,
						'from_status' => $e->from_status,
						'to_status' => $e->to_status,
						'note' => $e->note,
						'created_at' => $e->created_at?->toIso8601String(),
						'admin' => $e->admin ? [ 'id' => $e->admin->id, 'name' => $e->admin->name, 'email' => $e->admin->email ] : null,
					];
				});
			return response()->json(['events' => $events]);
		});
	});
});
