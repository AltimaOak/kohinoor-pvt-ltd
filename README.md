# Kohinoor Complex Website

A modern and premium commercial website for **Kohinoor Complex**, featuring a futuristic sky-blue themed UI, elegant animations, and a professional business-focused design.

##  Features

* Modern Landing Page
* About Page
* Services Page
* Events Page


##  Pages

### Home

Main showcase page featuring:

* Hero Section
* Services Preview
* Events Preview
* Gallery
* Contact Section

### About

Information about:

* Kohinoor Complex
* Vision & Mission
* Infrastructure
* Commercial Environment

### Services

Showcases the facilities and services provided by the complex.

### Events

Displays:

* Upcoming Events
* Event Gallery

##  Theme

The website uses a premium:

* Sky Blue
* White
* Navy Accent

design system with modern UI/UX principles.

## Admin Portal Deployment

The admin route temporarily accepts both `kohinoor-pvt-ltd.vercel.app` and the configured `ADMIN_HOST`. The temporary admin URL is `https://kohinoor-pvt-ltd.vercel.app/admin`. When switching to a custom admin domain, remove the temporary host allowance and set `ADMIN_HOST` to the custom hostname. Vercel controls DNS for `vercel.app` hostnames; use a custom subdomain you control if you need a separate admin hostname.

Configure these production environment variables in Vercel:

* `ADMIN_PASSWORD`: a strong, unique admin password.
* `ADMIN_SESSION_SECRET`: a randomly generated secret with at least 32 characters.

Both variables are required. The admin portal remains protected by its password login; using a separate hostname is URL isolation, not a replacement for authentication.



##  License

This project is created for Kohinoor Complex.
