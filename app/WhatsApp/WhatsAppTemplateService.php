<?php

declare(strict_types=1);

namespace App\WhatsApp;

use InvalidArgumentException;

final class WhatsAppTemplateService
{
    /**
     * @param  array<string, string|int|null>  $data
     */
    public function render(string $templateKey, array $data, ?string $customBody = null): string
    {
        $body = $templateKey === 'custom'
            ? (string) $customBody
            : (string) config("whatsapp.templates.{$templateKey}.body", '');

        if (trim($body) === '') {
            throw new InvalidArgumentException('Isi pesan WhatsApp tidak boleh kosong.');
        }

        $replacements = [];

        foreach ($data as $key => $value) {
            $replacements['{'.$key.'}'] = (string) ($value ?? '');
        }

        return strtr($body, $replacements);
    }

    /**
     * @return array<int, array{key: string, label: string, body: string}>
     */
    public function templates(): array
    {
        return collect(config('whatsapp.templates', []))
            ->map(fn (array $template, string $key): array => [
                'key' => $key,
                'label' => $template['label'],
                'body' => $template['body'],
            ])
            ->values()
            ->all();
    }
}
