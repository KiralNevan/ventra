<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Services\AuditLogger;
use App\Services\CurrentOrganization;
use Closure;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

final class RecordAuditTrail
{
    public function __construct(
        private readonly AuditLogger $audit,
        private readonly CurrentOrganization $organization,
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if (in_array($request->method(), ['GET', 'HEAD', 'OPTIONS'], true)) {
            return $response;
        }

        $user = $request->user();

        if ($user === null) {
            return $response;
        }

        $route = $request->route();
        $routeName = $route?->getName();

        if (
            $routeName !== null
            && (str_starts_with($routeName, 'password.')
                || in_array($routeName, ['login', 'logout', 'register', 'verification.send', 'verification.verify', 'password.confirm'], true))
        ) {
            return $response;
        }

        $parameters = $route?->parameters() ?? [];
        $subject = null;

        foreach ($parameters as $parameter) {
            if ($parameter instanceof Model) {
                $subject = $parameter;
                break;
            }
        }

        $action = $route?->getName() ?? strtolower($request->method()).' '.$request->path();
        $routeParameters = [];

        foreach ($parameters as $key => $value) {
            $routeParameters[$key] = $value instanceof Model ? $value->getKey() : (is_scalar($value) ? $value : null);
        }

        $inputLabel = null;

        foreach (['title', 'label', 'full_name', 'session_name', 'name'] as $inputKey) {
            $value = $request->input($inputKey);

            if (is_string($value) && trim($value) !== '') {
                $inputLabel = Str::limit($value, 180, '…');
                break;
            }
        }

        $this->audit->log(
            $action,
            $subject,
            [
                'route' => $action,
                'method' => $request->method(),
                'status' => $response->getStatusCode(),
                'parameters' => array_filter($routeParameters, static fn (mixed $value): bool => $value !== null),
            ],
            $user,
            $this->organization->id(),
            $inputLabel,
        );

        return $response;
    }
}
