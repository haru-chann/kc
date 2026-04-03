export type PropertyStatus = "pending" | "approved" | "rejected" | "deleted";
export type PropertyType = "residential" | "commercial" | "land" | "plots" | "luxury" | "agricultural" | "hostel" | "rental";

export interface Property {
  id: string;
  title: string;
  propertyType: PropertyType | string;
  bedrooms?: number;
  bathrooms?: number;
  area: number;
  description: string;
  category?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  locality?: string;
  googleMapsLink?: string;
  price: number;
  priceType: "sale" | "rent";
  furnishing?: string;
  facing?: string;
  amenities?: (string | { name: string; quantity?: number })[];
  parking?: string;
  name: string;
  email: string;
  phone: string;
  images: string[];
  thumbnail: string;
  searchKeywords: string[];
  location?: any;
  vrTour?: {
    type: "youtube" | "panorama";
    url: string;
  };
  userId: string;
  status: PropertyStatus;
  sponsored?: boolean;
  sponsorshipRequested?: boolean;
  rejectionReason?: string;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  phone?: string;
  photoURL?: string;
  role: string;
  createdAt: string;
}

export interface Inquiry {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  propertyId: string;
  propertyTitle: string;
  propertyOwnerId: string;
  type: "contact" | "visit";
  status: "pending" | "resolved";
  createdAt: string;
}

export type NotificationType = "approved" | "rejected" | "visit" | "custom";

export interface Notification {
  id: string;
  userId: string;
  subject: string;
  body: string;
  type: NotificationType;
  read: boolean;
  openedAt?: string;
  createdAt: string;
}
