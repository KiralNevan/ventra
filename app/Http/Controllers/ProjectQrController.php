<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\EventProject;
use App\Services\MagicLinkService;
use App\Services\QrCodeService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

final class ProjectQrController extends Controller
{
    public function rundown(
        Request $request,
        EventProject $project,
        MagicLinkService $links,
        QrCodeService $qrCode,
    ): Response {
        Gate::authorize('update', $project);

        $slug = $links->ensureRundownQrSlug($project);
        $svg = $qrCode->svg($links->qrRundownUrl($slug));
        $filename = 'rundown-'.(Str::slug($project->title) ?: $project->id).'.svg';

        return response($svg, 200, [
            'Content-Type' => 'image/svg+xml; charset=UTF-8',
            'Content-Disposition' => ($request->boolean('download') ? 'attachment' : 'inline').'; filename="'.$filename.'"',
            'Cache-Control' => 'private, max-age=300',
        ]);
    }
}
