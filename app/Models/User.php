<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\MembershipRole;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'current_organization_id',
        'google_id',
        'avatar_url',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function currentOrganization(): BelongsTo
    {
        return $this->belongsTo(Organization::class, 'current_organization_id');
    }

    public function memberships(): HasMany
    {
        return $this->hasMany(Membership::class);
    }

    public function organizations(): BelongsToMany
    {
        return $this->belongsToMany(Organization::class, 'memberships')
            ->withPivot('role')
            ->withTimestamps();
    }

    public function membershipIn(Organization $organization): ?Membership
    {
        return $this->memberships()
            ->where('organization_id', $organization->id)
            ->first();
    }

    public function roleIn(Organization $organization): ?MembershipRole
    {
        return $this->membershipIn($organization)?->role;
    }

    public function isMemberOf(Organization $organization): bool
    {
        return $this->membershipIn($organization) !== null;
    }

    public function hasRoleIn(Organization $organization, MembershipRole ...$roles): bool
    {
        $role = $this->roleIn($organization);

        return $role !== null && in_array($role, $roles, true);
    }
}
