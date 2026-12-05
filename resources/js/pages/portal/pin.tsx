import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Head, useForm } from '@inertiajs/react';
import { LockKeyhole } from 'lucide-react';
import { type FormEvent } from 'react';

interface PortalProject {
    title: string;
    client_name: string;
    event_date: string | null;
    venue: string | null;
    status_label: string;
}

export default function PortalPin({ token, project }: { token: string; project: PortalProject }) {
    const { data, setData, post, processing, errors } = useForm({ pin: '' });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        post(route('portal.unlock', { token }));
    };

    return (
        <div className="bg-muted/30 flex min-h-screen items-center justify-center p-4">
            <Head title={`Portal ${project.title}`} />
            <Card className="w-full max-w-md">
                <CardHeader className="text-center">
                    <div className="bg-primary/10 text-primary mx-auto mb-2 flex size-12 items-center justify-center rounded-full">
                        <LockKeyhole className="size-6" />
                    </div>
                    <CardTitle>Portal Klien</CardTitle>
                    <CardDescription>{project.title}</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={submit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="pin">PIN 4 digit</Label>
                            <Input
                                id="pin"
                                inputMode="numeric"
                                maxLength={4}
                                value={data.pin}
                                onChange={(event) => setData('pin', event.target.value.replace(/\D/g, '').slice(0, 4))}
                                placeholder="••••"
                                autoFocus
                                required
                            />
                            {errors.pin && <p className="text-destructive text-sm">{errors.pin}</p>}
                        </div>
                        <Button type="submit" className="w-full" disabled={processing}>
                            {processing ? 'Memeriksa...' : 'Buka Portal'}
                        </Button>
                    </form>
                    <p className="text-muted-foreground mt-4 text-center text-xs">Powered by Ventra</p>
                </CardContent>
            </Card>
        </div>
    );
}
