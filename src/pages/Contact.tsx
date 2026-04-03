import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Helmet } from "react-helmet-async";
import { 
  Phone, 
  Mail, 
  MapPin, 
  Clock, 
  Send
} from "lucide-react";
import { toast } from "sonner";
import { db } from "@/lib/firebase";
import { collection, addDoc, doc, getDoc } from "firebase/firestore";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const contactSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().min(10, "Phone number must be at least 10 digits"),
  subject: z.string().min(1, "Please select a subject"),
  message: z.string().min(10, "Message must be at least 10 characters"),
});

type ContactFormValues = z.infer<typeof contactSchema>;

export default function Contact() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [settings, setSettings] = useState({
    email: "info@kcassociates.in",
    phone: "+91 98765 43210",
    address: "123 Real Estate Avenue, Bandra West, Mumbai, Maharashtra 400050",
    emailBoilerplate: ""
  });

  const { register, handleSubmit, formState: { errors }, reset, control } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      subject: "",
      message: ""
    }
  });


  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const docRef = doc(db, "site_settings", "global");
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setSettings(docSnap.data() as any);
        }
      } catch (error) {
        console.error("Failed to fetch settings:", error);
      }
    };
    fetchSettings();
  }, []);

  const onSubmit = async (data: ContactFormValues) => {
    setIsSubmitting(true);
    try {
      const subject = encodeURIComponent(`${data.subject.toUpperCase()}: Inquiry from ${data.name}`);
      const bodyText = `Name: ${data.name}\nEmail: ${data.email}\nPhone: ${data.phone}\n\nMessage:\n${data.message}\n\n---\n${settings.emailBoilerplate || ""}`;
      const body = encodeURIComponent(bodyText);
      
      const recipientEmail = settings.email.includes('<') 
        ? settings.email.split('<')[1].split('>')[0].trim() 
        : settings.email.trim();
        
      const mailtoUrl = `mailto:${recipientEmail}?subject=${subject}&body=${body}`;
      
      // Redirect to mail app
      window.location.href = mailtoUrl;
      
      toast.success("Opening your mail app...");
      reset();
    } catch (error: any) {
      console.error(error);
      toast.error("Failed to open mail app");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Contact Us | KC Associates</title>
        <meta name="description" content="Get in touch with KC Associates. We're here to help you find your dream property." />
      </Helmet>
      
      <>
        <div className="pt-20 min-h-screen bg-background selection:bg-primary/20">
          <div className="relative bg-primary py-24 md:py-32 overflow-hidden">
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10" />
            <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-primary/50 to-primary pointer-events-none" />
            
            <div className="container relative z-10 text-center">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
                <h1 className="text-3xl md:text-5xl lg:text-6xl font-bold text-primary-foreground mb-4 tracking-tight">
                  Let's Connect
                </h1>
                <p className="text-base md:text-xl text-primary-foreground/90 max-w-xl mx-auto font-medium leading-relaxed">
                  Experience premium real estate services with a personal touch.
                </p>
              </motion.div>
            </div>
          </div>

          <div className="container -mt-16 relative z-20 pb-24">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-1 space-y-8">
                <div className="glass-card p-6 shadow-xl border-white/20">
                  <h2 className="text-xl font-bold text-foreground mb-6 flex items-center gap-3">
                    <div className="w-1.5 h-6 bg-primary rounded-full" />
                    Contact Info
                  </h2>
                  <div className="space-y-8">
                    {[
                      { icon: MapPin, title: "Our Office", value: settings.address, link: null },
                      { icon: Phone, title: "Call Us", value: settings.phone, link: `tel:${settings.phone.replace(/[^0-9+]/g, '')}` },
                      { icon: Mail, title: "Email Us", value: settings.email, link: `mailto:${settings.email}` },
                      { icon: Clock, title: "Working Hours", value: "Mon - Sat: 9:00 AM - 7:00 PM\nSunday: 10:00 AM - 5:00 PM", link: null },
                    ].map((item, idx) => (
                      <div key={idx} className="flex items-start gap-5 group">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0 group-hover:bg-primary group-hover:text-white transition-all duration-300">
                          <item.icon className="w-5 h-6 text-primary group-hover:text-white transition-colors" />
                        </div>
                        <div>
                          <h3 className="font-bold text-[10px] uppercase tracking-widest text-muted-foreground mb-0.5">{item.title}</h3>
                          {item.link ? (
                            <a href={item.link} className="text-foreground text-base font-bold hover:text-primary transition-colors">
                              {item.value}
                            </a>
                          ) : (
                            <p className="text-foreground text-base font-bold whitespace-pre-wrap leading-tight">
                              {item.value}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-[2.5rem] overflow-hidden h-80 shadow-2xl border-4 border-white/50 dark:border-white/5">
                  <iframe
                    src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3771.123!2d72.8264!3d19.0544!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTnCsDAzJzE1LjgiTiA3MsKwNDknMzUuMSJF!5e0!3m2!1sen!2sin!4v1234567890"
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    allowFullScreen
                    loading="lazy"
                    className="grayscale hover:grayscale-0 transition-all duration-700"
                  />
                </div>
              </div>

              <div className="lg:col-span-2">
                <div className="glass-card p-6 md:p-10 shadow-xl border-white/20">
                  <div className="mb-8">
                    <h2 className="text-2xl font-bold text-foreground mb-1 flex items-center gap-3">
                       <div className="w-1.5 h-6 bg-primary rounded-full" />
                       Send Us a Message
                    </h2>
                    <p className="text-muted-foreground text-sm font-medium">Your inquiry will be sent directly to our administrative team via email.</p>
                  </div>
                  
                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-1.5">
                        <label htmlFor="name" className="text-[10px] font-bold uppercase tracking-widest text-foreground/70 ml-1">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          id="name"
                          {...register("name")}
                          className="w-full px-5 py-3 bg-muted/50 border-2 border-transparent focus:border-primary/20 rounded-xl focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all font-bold placeholder:font-medium"
                          placeholder="John Doe"
                        />
                        {errors.name && <p className="text-destructive text-[10px] font-bold uppercase tracking-tight mt-1 ml-1">{errors.name.message}</p>}
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="email" className="text-[10px] font-bold uppercase tracking-widest text-foreground/70 ml-1">
                          Email Address *
                        </label>
                        <input
                          type="email"
                          id="email"
                          {...register("email")}
                          className="w-full px-5 py-3 bg-muted/50 border-2 border-transparent focus:border-primary/20 rounded-xl focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all font-bold placeholder:font-medium"
                          placeholder="john@example.com"
                        />
                        {errors.email && <p className="text-destructive text-[10px] font-bold uppercase tracking-tight mt-1 ml-1">{errors.email.message}</p>}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-1.5">
                        <label htmlFor="phone" className="text-[10px] font-bold uppercase tracking-widest text-foreground/70 ml-1">
                          Phone Number *
                        </label>
                        <input
                          type="tel"
                          id="phone"
                          {...register("phone")}
                          className="w-full px-5 py-3 bg-muted/50 border-2 border-transparent focus:border-primary/20 rounded-xl focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all font-bold placeholder:font-medium"
                          placeholder="+91 98765 43210"
                        />
                        {errors.phone && <p className="text-destructive text-[10px] font-bold uppercase tracking-tight mt-1 ml-1">{errors.phone.message}</p>}
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="subject" className="text-[10px] font-bold uppercase tracking-widest text-foreground/70 ml-1">
                          Subject *
                        </label>
                        <Controller
                          name="subject"
                          control={control}
                          render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value}>
                              <SelectTrigger className="w-full h-auto px-5 py-3 bg-muted/50 border-2 border-transparent focus:border-primary/20 rounded-xl focus:ring-4 focus:ring-primary/5 transition-all font-bold">
                                <SelectValue placeholder="Select a subject" />
                              </SelectTrigger>
                              <SelectContent className="rounded-xl border-border/50 shadow-2xl">
                                <SelectItem value="buy" className="rounded-lg py-2.5 font-medium">Looking to Buy</SelectItem>
                                <SelectItem value="rent" className="rounded-lg py-2.5 font-medium">Looking to Rent</SelectItem>
                                <SelectItem value="sell" className="rounded-lg py-2.5 font-medium">Want to Sell/List Property</SelectItem>
                                <SelectItem value="visit" className="rounded-lg py-2.5 font-medium">Schedule a Visit</SelectItem>
                                <SelectItem value="other" className="rounded-lg py-2.5 font-medium">Other Inquiry</SelectItem>
                              </SelectContent>
                            </Select>
                          )}
                        />
                        {errors.subject && <p className="text-destructive text-[10px] font-bold uppercase tracking-tight mt-1 ml-1">{errors.subject.message}</p>}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="message" className="text-[10px] font-bold uppercase tracking-widest text-foreground/70 ml-1">
                        Message *
                      </label>
                      <textarea
                        id="message"
                        {...register("message")}
                        rows={6}
                        className="w-full px-5 py-3 bg-muted/50 border-2 border-transparent focus:border-primary/20 rounded-xl focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all font-bold placeholder:font-medium resize-none"
                        placeholder="Tell us how we can help you..."
                      />
                      {errors.message && <p className="text-destructive text-[10px] font-bold uppercase tracking-tight mt-1 ml-1">{errors.message.message}</p>}
                    </div>

                    <Button 
                      type="submit" 
                      className="w-full md:w-auto px-10 py-6 rounded-xl bg-primary text-white font-bold text-base shadow-xl shadow-primary/30 hover:shadow-primary/40 hover:-translate-y-1 active:scale-95 transition-all"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <>
                          <div className="w-5 h-5 border-4 border-white/30 border-t-white rounded-full animate-spin mr-3" />
                          Redirecting...
                        </>
                      ) : (
                        <>
                          <Send className="w-5 h-5 mr-3" />
                          Send Message
                        </>
                      )}
                    </Button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      </>
    </>
  );
}
