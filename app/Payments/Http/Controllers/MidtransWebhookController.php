<?php

declare(strict_types=1);

namespace App\Payments\Http\Controllers;

use App\Payments\Enums\GatewayName;
use App\Payments\Exceptions\PaymentException;
use App\Payments\Services\PaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

final class MidtransWebhookController
{
    public function __invoke(Request $request, PaymentService $payments): JsonResponse
    {
        try {
            $event = $payments->handleWebhook(GatewayName::MIDTRANS, $request);

            return response()->json([
                'message' => 'OK',
                'event_id' => $event->event_id,
                'status' => $event->status->value,
            ]);
        } catch (PaymentException $exception) {
            $status = $exception->getCode();

            if ($status < 400 || $status > 599) {
                $status = 422;
            }

            return response()->json([
                'message' => $exception->getMessage(),
            ], $status);
        } catch (Throwable $exception) {
            report($exception);

            return response()->json([
                'message' => 'Webhook gagal diproses.',
            ], 500);
        }
    }
}
