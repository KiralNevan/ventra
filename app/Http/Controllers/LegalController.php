<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

final class LegalController extends Controller
{
    public function terms(): Response
    {
        return $this->show('terms');
    }

    public function privacy(): Response
    {
        return $this->show('privacy');
    }

    private function show(string $key): Response
    {
        $document = config("legal.documents.{$key}");
        $path = is_array($document) ? ($document['path'] ?? null) : null;

        abort_unless(is_string($path) && File::exists($path), 404);

        $html = Str::markdown(File::get($path), [
            'html_input' => 'strip',
            'allow_unsafe_links' => false,
        ]);

        // H1 sudah dirender oleh halaman React; buang H1 pertama dari Markdown
        // agar judul tidak muncul dua kali.
        $html = preg_replace('/^\s*<h1>.*?<\/h1>/s', '', $html, 1) ?? $html;

        return Inertia::render('legal/show', [
            'title' => $document['title'],
            'updatedAt' => $document['updated_at'],
            'html' => $html,
        ]);
    }
}
