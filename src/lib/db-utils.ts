import { Invitation } from "@/lib/invitations";

export function toClientInvitation(dbInv: any): Invitation {
  return {
    ...dbInv,
    eventDate: dbInv.eventDate?.toISOString(),
    seatingRevealDate: dbInv.seatingRevealDate?.toISOString(),
    rsvpDeadlineDate: dbInv.rsvpDeadlineDate?.toISOString(),
    paidAt: dbInv.paidAt?.toISOString(),
    galleryImages: dbInv.galleryImages ? JSON.parse(dbInv.galleryImages) : [],
    programItems: dbInv.programItems ? JSON.parse(dbInv.programItems) : [],
    registryItems: dbInv.registryItems ? JSON.parse(dbInv.registryItems) : [],
    registryAccounts: dbInv.registryAccounts ? JSON.parse(dbInv.registryAccounts) : [],
    customColors: dbInv.customColors ? JSON.parse(dbInv.customColors) : undefined,
    customFonts: dbInv.customFonts ? JSON.parse(dbInv.customFonts) : undefined,
  };
}

export function toDbInvitation(clientInv: Partial<Invitation>): any {
  const dbData: any = { ...clientInv };
  
  if (clientInv.eventDate) dbData.eventDate = new Date(clientInv.eventDate);
  if (clientInv.seatingRevealDate !== undefined) dbData.seatingRevealDate = clientInv.seatingRevealDate ? new Date(clientInv.seatingRevealDate) : null;
  if (clientInv.rsvpDeadlineDate !== undefined) dbData.rsvpDeadlineDate = clientInv.rsvpDeadlineDate ? new Date(clientInv.rsvpDeadlineDate) : null;
  
  if (clientInv.galleryImages) dbData.galleryImages = JSON.stringify(clientInv.galleryImages);
  if (clientInv.programItems) dbData.programItems = JSON.stringify(clientInv.programItems);
  if (clientInv.registryItems) dbData.registryItems = JSON.stringify(clientInv.registryItems);
  if (clientInv.registryAccounts) dbData.registryAccounts = JSON.stringify(clientInv.registryAccounts);
  if (clientInv.customColors) dbData.customColors = JSON.stringify(clientInv.customColors);
  if (clientInv.customFonts) dbData.customFonts = JSON.stringify(clientInv.customFonts);
  
  // Remove id from update data
  delete dbData.id;
  delete dbData.userId;
  delete dbData.createdAt;
  delete dbData.updatedAt;
  // Payment fields are managed exclusively by the payment system
  delete dbData.isPaid;
  delete dbData.paidAt;
  delete dbData.tier;
  delete dbData.payment;
  
  return dbData;
}
