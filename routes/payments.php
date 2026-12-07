<?php

declare(strict_types=1);

use App\Payments\Http\Controllers\MidtransWebhookController;
use Illuminate\Support\Facades\Route;

// Provider menambahkan prefix /api. Kalau file ini dipindah ke routes/api.php,
// hapus pemanggilan route dari provider agar tidak dobel.
Route::post('/webhooks/midtrans', MidtransWebhookController::class)
    ->middleware('throttle:120,1')
    ->name('payments.webhooks.midtrans');
