<?php

declare(strict_types=1);

namespace App\Models\Concerns;

use App\Services\CurrentOrganization;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

trait BelongsToOrganization
{
    protected static function bootBelongsToOrganization(): void
    {
        static::addGlobalScope('organization', function (Builder $builder): void {
            $organizationId = app(CurrentOrganization::class)->id();

            if ($organizationId !== null) {
                $builder->where(
                    $builder->getModel()->getTable().'.organization_id',
                    $organizationId,
                );

                return;
            }

            // Fail closed: jangan pernah mengembalikan data tenant lintas
            // organisasi ketika konteks organisasi belum di-resolve.
            $builder->whereRaw('1 = 0');
        });

        static::creating(function (Model $model): void {
            if ($model->getAttribute('organization_id') !== null) {
                return;
            }

            $organizationId = app(CurrentOrganization::class)->id();

            if ($organizationId !== null) {
                $model->setAttribute('organization_id', $organizationId);
            }
        });
    }
}
