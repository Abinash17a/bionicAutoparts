import {
    Mail,
    Phone,
    Zap,
    Shield,
    Users,
  } from "lucide-react"

export const contactMethods = [
    {
      icon: Mail,
      title: "Email Support",
      items: [
        { label: "Parts & VIN Fitment Desk", value: "part@usausedautopart.com", type: "email" },
        { label: "Orders, Shipping & Warranty (RA)", value: "part@usausedautopart.com", type: "email" },
      ],
    },
    {
      icon: Phone,
      title: "Phone Support",
      items: [
        { label: "Main Line", value: "+1 617 318 7948", type: "phone" },
        { label: "Parts Hotline", value: "+1 617 318 7948", type: "phone" },
      ],
    },
  ]

  export const locations = [
    {
      name: "Quincy Headquarters & Parts Desk",
      address: "86 E Howard St, Quincy, MA 02169, USA",
      type: "Headquarters & Distribution",
    },
  ]

  export const features = [
    {
      icon: Zap,
      title: "Fast Response",
      description: "Get replies within few hours during business hours",
      color: "bg-blue-600",
    },
    {
      icon: Shield,
      title: "Secure Communication",
      description: "Your information is protected with enterprise-grade security",
      color: "bg-blue-600",
    },
    {
      icon: Users,
      title: "Expert Support",
      description: "Talk to automotive specialists who understand your needs",
      color: "bg-blue-600",
    },
  ]

