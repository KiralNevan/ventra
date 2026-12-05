import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Head, router } from '@inertiajs/react';
import { CheckCircle2, MapPin } from 'lucide-react';

interface Assignment {
    crew_name: string | null;
    crew_role: string | null;
    checked_in_at: string | null;
    project: {
        title: string | null;
        event_date: string | null;
        venue: string | null;
    };
}

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
});

export default function CheckInShow({ token, assignment }: { token: string; assignment: Assignment }) {
    const checkIn = () => {
        if (!navigator.geolocation) {
            router.post(route('checkin.store', { token }));
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                router.post(route('checkin.store', { token }), {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude,
                });
            },
            () => {
                router.post(route('checkin.store', { token }));
            },
            { enableHighAccuracy: false, timeout: 5000 },
        );
    };

    return (
        <div className="bg-muted/30 flex min-h-screen items-center justify-center p-4">
            <Head title="Check-in Kru" />
            <Card className="w-full max-w-md">
                <CardHeader className="text-center">
                    <div className="bg-primary/10 text-primary mx-auto mb-2 flex size-12 items-center justify-center rounded-full">
                        <CheckCircle2 className="size-6" />
                    </div>
                    <CardTitle>Check-in Kru</CardTitle>
                    <CardDescription>{assignment.crew_name}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-1 rounded-lg border p-3 text-sm">
                        <p className="font-medium">{assignment.project.title}</p>
                        <p className="text-muted-foreground flex items-center gap-1 text-xs">
                            <MapPin className="size-3.5" />
                            {assignment.project.venue || 'Venue belum diisi'}
                        </p>
                        <p className="text-muted-foreground text-xs">
                            {assignment.project.event_date ? dateFormatter.format(new Date(assignment.project.event_date)) : '-'}
                        </p>
                        <p className="text-muted-foreground text-xs">Peran: {assignment.crew_role}</p>
                    </div>

                    {assignment.checked_in_at ? (
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                            Sudah check-in pada {dateFormatter.format(new Date(assignment.checked_in_at))}.
                        </div>
                    ) : (
                        <Button className="w-full" onClick={checkIn}>
                            Check-in Sekarang
                        </Button>
                    )}

                    <p className="text-muted-foreground text-center text-xs">Powered by Ventra</p>
                </CardContent>
            </Card>
        </div>
    );
}
