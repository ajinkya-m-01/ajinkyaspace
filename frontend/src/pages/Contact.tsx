import { motion } from "framer-motion";
import PageTransition from "@/components/PageTransition";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import CursorFollower from "@/components/CursorFollower";
import ScrollLine from "@/components/ScrollLine";
import ContactForm from "@/components/ContactForm";
import { EASE } from "@/lib/motion";

const Contact = () => {
  return (
    <PageTransition>
      <CursorFollower />
      <ScrollLine />
      <main className="relative relative">
        <Navigation />
        
        {/* Hero Section */}
        <section className="min-h-[50vh] flex items-center justify-center px-6 md:px-12 lg:px-20 xl:px-32 pt-32 pb-12 bg-background">
          <div className="w-full max-w-screen-xl mx-auto text-center">
            <motion.p
              className="text-xs md:text-sm uppercase tracking-wider text-accent-lime mb-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2, ease: EASE }}>
              Get in Touch
            </motion.p>

            <motion.h1
              className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-light tracking-tight leading-tight mb-6"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3, ease: EASE }}>
              Let's Work Together
            </motion.h1>

            <motion.p
              className="text-base md:text-lg text-foreground/70 max-w-2xl mx-auto"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.5, ease: EASE }}>
              Have a project in mind or just want to say hello? Fill out the form below and I'll get back to you as soon as possible.
            </motion.p>
          </div>
        </section>

        {/* Contact Form Section */}
        <section className="py-12 md:py-20 px-6 md:px-12 lg:px-20 xl:px-32 bg-background">
          <div className="w-full max-w-3xl mx-auto">
            <ContactForm />
          </div>
        </section>

        <Footer />
      </main>
    </PageTransition>
  );
};
export default Contact;