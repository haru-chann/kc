import { db } from "@/lib/firebase";
import { collection, addDoc } from "firebase/firestore";

const properties = [
  {
    title: "Luxury 4 BHK Villa in Bandra West",
    price: 85000000,
    area: 3500,
    location: "Bandra West, Mumbai",
    category: "luxury",
    type: "buy",
    bedrooms: 4,
    bathrooms: 4,
    thumbnail: "https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=800&q=80",
    isNew: true,
    hasVR: true,
    createdAt: new Date().toISOString(),
  },
  {
    title: "Modern 3 BHK Apartment in Andheri",
    price: 25000000,
    area: 1850,
    location: "Andheri East, Mumbai",
    category: "residential",
    type: "buy",
    bedrooms: 3,
    bathrooms: 3,
    thumbnail: "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&q=80",
    hasVR: true,
    createdAt: new Date().toISOString(),
  },
  {
    title: "Premium Office Space in BKC",
    price: 150000,
    area: 2500,
    location: "BKC, Mumbai",
    category: "commercial",
    type: "rent",
    thumbnail: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=80",
    isNew: true,
    createdAt: new Date().toISOString(),
  },
  {
    title: "Spacious 2 BHK in Powai",
    price: 18500000,
    area: 1200,
    location: "Powai, Mumbai",
    category: "residential",
    type: "buy",
    bedrooms: 2,
    bathrooms: 2,
    thumbnail: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800&q=80",
    createdAt: new Date().toISOString(),
  },
];

export const seedProperties = async () => {
  try {
    const propertiesCol = collection(db, "properties");
    for (const property of properties) {
      await addDoc(propertiesCol, property);
    }
    console.log("Database seeded successfully!");
  } catch (error) {
    console.error("Error seeding database:", error);
  }
};
