import { Layout } from "@/components/layout/Layout";
import { Helmet } from "react-helmet-async";
import { 
  Building2, 
  Users, 
  Award, 
  Target,
  ArrowRight
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";


const values = [
  {
    icon: Target,
    title: "Client-First Approach",
    description: "We prioritize your needs and work tirelessly to find the perfect property that matches your requirements."
  },
  {
    icon: Award,
    title: "Transparency",
    description: "Clear pricing, honest assessments, and no hidden fees. What you see is what you get."
  },
  {
    icon: Users,
    title: "Expert Guidance",
    description: "Our team of experienced professionals guides you through every step of your property journey."
  },
  {
    icon: Building2,
    title: "Premium Quality",
    description: "We list only verified properties that meet our high standards of quality and value."
  },
];


export default function About() {
  return (
    <>
      <Helmet>
        <title>About Us | KC Associates - Your Trusted Real Estate Partner</title>
        <meta name="description" content="Learn about KC Associates, your trusted real estate partner in Mumbai. Discover our mission, values, and the team behind our success." />
      </Helmet>
      
      <Layout>
        <div className="pt-20 min-h-screen bg-background">
          {/* Hero */}
          <div className="bg-primary py-16 md:py-24">
            <div className="container">
              <div className="max-w-3xl">
                <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-primary-foreground mb-6">
                  Your Trusted Partner in Real Estate
                </h1>
                <p className="text-lg text-primary-foreground/80">
                  KC Associates has been helping families and businesses find their perfect 
                  properties since 2015. With VR tours, transparent pricing, and expert guidance, 
                  we make your property journey seamless.
                </p>
              </div>
            </div>
          </div>



          {/* Values */}
          <section className="py-16 md:py-24 bg-muted">
            <div className="container">
              <div className="text-center mb-12">
                <h2 className="section-heading mb-4">Our Values</h2>
                <p className="text-muted-foreground max-w-2xl mx-auto">
                  These core principles guide everything we do at KC Associates
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {values.map((value) => (
                  <div key={value.title} className="property-card p-6">
                    <div className="w-12 h-12 rounded-xl bg-primary-light flex items-center justify-center mb-4">
                      <value.icon className="w-6 h-6 text-primary" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">
                      {value.title}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {value.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>


          {/* CTA */}
          <section className="py-16 md:py-24 bg-primary">
            <div className="container text-center">
              <h2 className="text-3xl md:text-4xl font-bold text-primary-foreground mb-4">
                Ready to Find Your Dream Property?
              </h2>
              <p className="text-lg text-primary-foreground/80 mb-8 max-w-2xl mx-auto">
                Let our experts help you navigate the real estate market and find 
                the perfect property for your needs.
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <Link to="/listings">
                  <Button className="bg-primary-foreground text-primary hover:bg-primary-foreground/90 px-8 py-6 text-lg">
                    Browse Properties
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
                <Link to="/contact">
                  <Button variant="outline" className="border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10 px-8 py-6 text-lg">
                    Contact Us
                  </Button>
                </Link>
              </div>
            </div>
          </section>
        </div>
      </Layout>
    </>
  );
}
