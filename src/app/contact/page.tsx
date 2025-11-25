
"use client";
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { saveContactAction } from '@/lib/actions';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useActionState, useEffect, useRef } from 'react';

export default function ContactPage() {
  const [state, formAction] = useActionState(saveContactAction, null);
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    if (!state) return;
    if ((state as any).success) {
      toast({ title: 'Message sent', description: 'We will get back to you soon.' });
      formRef.current?.reset();
    } else if ((state as any).success === false && (state as any).message) {
      toast({ title: 'Could not send', description: (state as any).message, variant: 'destructive' });
    }
  }, [state, toast]);
  return (
    <div className="bg-background">
      <div className="container mx-auto px-4 py-12">
        <div className="text-center space-y-4 mb-12">
          <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl">
            Get in Touch
          </h1>
          <p className="text-muted-foreground md:text-xl max-w-2xl mx-auto">
            We'd love to hear from you! Whether you have a question, feedback, or just want to say hello, feel free to reach out.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-12 max-w-6xl mx-auto">
            <div className="space-y-8">
                <div className="flex items-center gap-4">
                    <Mail className="w-8 h-8 text-primary"/>
                    <div>
                        <h3 className="text-xl font-semibold">Email</h3>
                        <p className="text-muted-foreground">CookQuick9898@gmail.com</p>
                    </div>
                </div>
                 <div className="flex items-center gap-4">
                    <Phone className="w-8 h-8 text-primary"/>
                    <div>
                        <h3 className="text-xl font-semibold">Phone</h3>
                        <p className="text-muted-foreground">9106040422</p>
                    </div>
                </div>
                 <div className="flex items-center gap-4">
                    <MapPin className="w-8 h-8 text-primary"/>
                    <div>
                        <h3 className="text-xl font-semibold">Office</h3>
                        <p className="text-muted-foreground">Anand,Gujarat</p>
                    </div>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Send us a Message</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <form ref={formRef} action={formAction} className="space-y-4">
                    <Input name="name" placeholder="Your Name" required />
                    <Input name="email" type="email" placeholder="Your Email" required />
                    <Textarea name="message" placeholder="Your Message" className="min-h-[150px]" required/>
                    <Button type="submit" className="w-full">Send Message</Button>
                  </form>
                </CardContent>
            </Card>
        </div>

      </div>
    </div>
  );
}
