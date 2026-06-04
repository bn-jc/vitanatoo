import { prisma } from "@/lib/db";
import { deleteInvitationAssets, deleteR2Asset } from "@/lib/r2";

export interface DeletedPayloadUser {
  user: any;
  invitations: any[];
  payments: any[];
}

export interface DeletedPayloadInvitation {
  invitation: any;
  guests: any[];
  messages: any[];
  tables: any[];
  payment: any | null;
}

/**
 * Soft deletes a User by packaging them and all their cascade relations,
 * storing them in DeletedItem, and hard-deleting the user from active tables.
 */
export async function softDeleteUser(userId: string, deletedBy: string) {
  // Fetch user and all related models that would cascade delete
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      invitations: {
        include: {
          guests: true,
          messages: true,
          tables: true,
          payment: true
        }
      },
      payments: true
    }
  });

  if (!user) throw new Error("Utilizador não encontrado");

  const payload: DeletedPayloadUser = {
    user: {
      id: user.id,
      phone: user.phone,
      password: user.password,
      name: user.name,
      role: user.role,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString()
    },
    invitations: user.invitations.map(inv => ({
      ...inv,
      eventDate: inv.eventDate ? inv.eventDate.toISOString() : null,
      rsvpDeadlineDate: inv.rsvpDeadlineDate ? inv.rsvpDeadlineDate.toISOString() : null,
      seatingRevealDate: inv.seatingRevealDate ? inv.seatingRevealDate.toISOString() : null,
      createdAt: inv.createdAt.toISOString(),
      updatedAt: inv.updatedAt.toISOString(),
      guests: inv.guests.map(g => ({ ...g, createdAt: g.createdAt.toISOString(), updatedAt: g.updatedAt.toISOString() })),
      messages: inv.messages.map(m => ({ ...m, createdAt: m.createdAt.toISOString(), updatedAt: m.updatedAt.toISOString() })),
      tables: inv.tables.map(t => ({ ...t, createdAt: t.createdAt.toISOString(), updatedAt: t.updatedAt.toISOString() })),
      payment: inv.payment ? {
        ...inv.payment,
        createdAt: inv.payment.createdAt.toISOString(),
        updatedAt: inv.payment.updatedAt.toISOString()
      } : null
    })),
    payments: user.payments.map(p => ({
      ...p,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString()
    }))
  };

  // Write to Recycle Bin
  await prisma.deletedItem.create({
    data: {
      type: "USER",
      originalId: userId,
      name: user.name || user.phone,
      payload: JSON.stringify(payload),
      deletedBy
    }
  });

  // Perform cascade delete from active DB
  await prisma.user.delete({
    where: { id: userId }
  });

  return true;
}

/**
 * Soft deletes an Invitation by packaging it and all related entities,
 * storing them in DeletedItem, and hard-deleting the invitation from active tables.
 */
export async function softDeleteInvitation(invitationId: string, deletedBy: string) {
  const invitation = await prisma.invitation.findUnique({
    where: { id: invitationId },
    include: {
      guests: true,
      messages: true,
      tables: true,
      payment: true
    }
  });

  if (!invitation) throw new Error("Convite não encontrado");

  const payload: DeletedPayloadInvitation = {
    invitation: {
      ...invitation,
      eventDate: invitation.eventDate ? invitation.eventDate.toISOString() : null,
      rsvpDeadlineDate: invitation.rsvpDeadlineDate ? invitation.rsvpDeadlineDate.toISOString() : null,
      seatingRevealDate: invitation.seatingRevealDate ? invitation.seatingRevealDate.toISOString() : null,
      createdAt: invitation.createdAt.toISOString(),
      updatedAt: invitation.updatedAt.toISOString()
    },
    guests: invitation.guests.map(g => ({ ...g, createdAt: g.createdAt.toISOString(), updatedAt: g.updatedAt.toISOString() })),
    messages: invitation.messages.map(m => ({ ...m, createdAt: m.createdAt.toISOString(), updatedAt: m.updatedAt.toISOString() })),
    tables: invitation.tables.map(t => ({ ...t, createdAt: t.createdAt.toISOString(), updatedAt: t.updatedAt.toISOString() })),
    payment: invitation.payment ? {
      ...invitation.payment,
      createdAt: invitation.payment.createdAt.toISOString(),
      updatedAt: invitation.payment.updatedAt.toISOString()
    } : null
  };

  await prisma.deletedItem.create({
    data: {
      type: "INVITATION",
      originalId: invitationId,
      name: invitation.title,
      payload: JSON.stringify(payload),
      deletedBy
    }
  });

  await prisma.invitation.delete({
    where: { id: invitationId }
  });

  return true;
}

/**
 * Soft deletes a Guest.
 */
export async function softDeleteGuest(guestId: string, deletedBy: string) {
  const guest = await prisma.guest.findUnique({
    where: { id: guestId }
  });

  if (!guest) throw new Error("Convidado não encontrado");

  const payload = {
    ...guest,
    createdAt: guest.createdAt.toISOString(),
    updatedAt: guest.updatedAt.toISOString()
  };

  await prisma.deletedItem.create({
    data: {
      type: "GUEST",
      originalId: guestId,
      name: guest.name,
      payload: JSON.stringify(payload),
      deletedBy
    }
  });

  await prisma.guest.delete({
    where: { id: guestId }
  });

  return true;
}

/**
 * Soft deletes a Table.
 */
export async function softDeleteTable(tableId: string, deletedBy: string) {
  const table = await prisma.table.findUnique({
    where: { id: tableId }
  });

  if (!table) throw new Error("Mesa não encontrada");

  const payload = {
    ...table,
    createdAt: table.createdAt.toISOString(),
    updatedAt: table.updatedAt.toISOString()
  };

  await prisma.deletedItem.create({
    data: {
      type: "TABLE",
      originalId: tableId,
      name: table.name,
      payload: JSON.stringify(payload),
      deletedBy
    }
  });

  await prisma.table.delete({
    where: { id: tableId }
  });

  return true;
}

/**
 * Soft deletes a Greeting Message.
 */
export async function softDeleteMessage(messageId: string, deletedBy: string) {
  const message = await prisma.message.findUnique({
    where: { id: messageId }
  });

  if (!message) throw new Error("Mensagem não encontrada");

  const payload = {
    ...message,
    createdAt: message.createdAt.toISOString(),
    updatedAt: message.updatedAt.toISOString()
  };

  await prisma.deletedItem.create({
    data: {
      type: "MESSAGE",
      originalId: messageId,
      name: `Felicitação de ${message.author}`,
      payload: JSON.stringify(payload),
      deletedBy
    }
  });

  await prisma.message.delete({
    where: { id: messageId }
  });

  return true;
}

/**
 * Restores a soft-deleted item from the Recycle Bin and recreates its active database records.
 */
export async function restoreItem(deletedItemId: string) {
  const item = await prisma.deletedItem.findUnique({
    where: { id: deletedItemId }
  });

  if (!item) throw new Error("Item da lixeira não encontrado");

  const data = JSON.parse(item.payload);

  if (item.type === "USER") {
    const payload = data as DeletedPayloadUser;

    // Check if phone number is already registered by an active user
    const existing = await prisma.user.findUnique({ where: { phone: payload.user.phone } });
    if (existing) {
      throw new Error(`Não é possível restaurar. O número de telemóvel ${payload.user.phone} já está em uso.`);
    }

    // Recreate User
    await prisma.user.create({
      data: {
        id: payload.user.id,
        phone: payload.user.phone,
        password: payload.user.password,
        name: payload.user.name,
        role: payload.user.role,
        createdAt: new Date(payload.user.createdAt),
        updatedAt: new Date(payload.user.updatedAt)
      }
    });

    // Recreate Invitations
    for (const inv of payload.invitations) {
      await prisma.invitation.create({
        data: {
          id: inv.id,
          title: inv.title,
          brideName: inv.brideName,
          groomName: inv.groomName,
          brideImage: inv.brideImage,
          groomImage: inv.groomImage,
          heroImage: inv.heroImage,
          splashImage: inv.splashImage,
          eventDate: inv.eventDate ? new Date(inv.eventDate) : null,
          location: inv.location,
          message: inv.message,
          templateId: inv.templateId,
          status: inv.status,
          showCountdown: inv.showCountdown,
          showVideo: inv.showVideo,
          videoUrl: inv.videoUrl,
          coupleVideoUrl: inv.coupleVideoUrl,
          showGuestbook: inv.showGuestbook,
          showGallery: inv.showGallery,
          galleryLayout: inv.galleryLayout,
          galleryImages: inv.galleryImages,
          showStory: inv.showStory,
          storyTitle: inv.storyTitle,
          storyContent: inv.storyContent,
          storyImage: inv.storyImage,
          showProgram: inv.showProgram,
          programItems: inv.programItems,
          musicUrl: inv.musicUrl,
          showSeating: inv.showSeating,
          seatingRevealDate: inv.seatingRevealDate ? new Date(inv.seatingRevealDate) : null,
          showRegistry: inv.showSeating,
          registryItems: inv.registryItems,
          registryAccounts: inv.registryAccounts,
          customColors: inv.customColors,
          customFonts: inv.customFonts,
          photoShape: inv.photoShape,
          layout: inv.layout,
          borderStyle: inv.borderStyle,
          programAlignment: inv.programAlignment,
          specialEffect: inv.specialEffect,
          showSplash: inv.showSplash,
          splashStyle: inv.splashStyle,
          splashSound: inv.splashSound,
          showParents: inv.showParents,
          requireMessageModeration: inv.requireMessageModeration,
          brideParents: inv.brideParents,
          groomParents: inv.groomParents,
          brideFather: inv.brideFather,
          brideMother: inv.brideMother,
          groomFather: inv.groomFather,
          groomMother: inv.groomMother,
          welcomeText: inv.welcomeText,
          eventTitle: inv.eventTitle,
          parentsText: inv.parentsText,
          programTitle: inv.programTitle,
          galleryTitle: inv.galleryTitle,
          messagesTitle: inv.messagesTitle,
          rsvpTitle: inv.rsvpTitle,
          seatingTitle: inv.seatingTitle,
          registryTitle: inv.registryTitle,
          splashIntro: inv.splashIntro,
          splashButton: inv.splashButton,
          rsvpDeadlineDate: inv.rsvpDeadlineDate ? new Date(inv.rsvpDeadlineDate) : null,
          isPaid: inv.isPaid,
          paidAt: inv.paidAt ? new Date(inv.paidAt) : null,
          tier: inv.tier,
          userId: payload.user.id,
          createdAt: new Date(inv.createdAt),
          updatedAt: new Date(inv.updatedAt)
        }
      });

      // Tables
      for (const t of inv.tables) {
        await prisma.table.create({
          data: {
            id: t.id,
            name: t.name,
            capacity: t.capacity,
            invitationId: inv.id,
            createdAt: new Date(t.createdAt),
            updatedAt: new Date(t.updatedAt)
          }
        });
      }

      // Guests (assign to restored tables if tableId was set)
      for (const g of inv.guests) {
        await prisma.guest.create({
          data: {
            id: g.id,
            name: g.name,
            phone: g.phone,
            count: g.count,
            status: g.status,
            invitationId: inv.id,
            tableId: g.tableId,
            createdAt: new Date(g.createdAt),
            updatedAt: new Date(g.updatedAt)
          }
        });
      }

      // Messages
      for (const m of inv.messages) {
        await prisma.message.create({
          data: {
            id: m.id,
            author: m.author,
            content: m.content,
            approved: m.approved,
            invitationId: inv.id,
            createdAt: new Date(m.createdAt),
            updatedAt: new Date(m.updatedAt)
          }
        });
      }

      // Payment (if any)
      if (inv.payment) {
        await prisma.payment.create({
          data: {
            id: inv.payment.id,
            userId: payload.user.id,
            invitationId: inv.id,
            tier: inv.payment.tier,
            amount: inv.payment.amount,
            method: inv.payment.method,
            payerPhone: inv.payment.payerPhone,
            transactionRef: inv.payment.transactionRef,
            status: inv.payment.status,
            adminNote: inv.payment.adminNote,
            createdAt: new Date(inv.payment.createdAt),
            updatedAt: new Date(inv.payment.updatedAt)
          }
        });
      }
    }

    // Recreate other payments that may not have been tied to active invites
    for (const p of payload.payments) {
      const exists = await prisma.payment.findUnique({ where: { id: p.id } });
      if (!exists) {
        await prisma.payment.create({
          data: {
            id: p.id,
            userId: payload.user.id,
            invitationId: p.invitationId,
            tier: p.tier,
            amount: p.amount,
            method: p.method,
            payerPhone: p.payerPhone,
            transactionRef: p.transactionRef,
            status: p.status,
            adminNote: p.adminNote,
            createdAt: new Date(p.createdAt),
            updatedAt: new Date(p.updatedAt)
          }
        });
      }
    }
  } 
  else if (item.type === "INVITATION") {
    const payload = data as DeletedPayloadInvitation;

    // Verify user still exists
    const userExists = await prisma.user.findUnique({ where: { id: payload.invitation.userId } });
    if (!userExists) {
      throw new Error("Não é possível restaurar o convite. O proprietário do convite já não existe no sistema.");
    }

    // Recreate Invitation
    await prisma.invitation.create({
      data: {
        id: payload.invitation.id,
        title: payload.invitation.title,
        brideName: payload.invitation.brideName,
        groomName: payload.invitation.groomName,
        brideImage: payload.invitation.brideImage,
        groomImage: payload.invitation.groomImage,
        heroImage: payload.invitation.heroImage,
        splashImage: payload.invitation.splashImage,
        eventDate: payload.invitation.eventDate ? new Date(payload.invitation.eventDate) : null,
        location: payload.invitation.location,
        message: payload.invitation.message,
        templateId: payload.invitation.templateId,
        status: payload.invitation.status,
        showCountdown: payload.invitation.showCountdown,
        showVideo: payload.invitation.showVideo,
        videoUrl: payload.invitation.videoUrl,
        coupleVideoUrl: payload.invitation.coupleVideoUrl,
        showGuestbook: payload.invitation.showGuestbook,
        showGallery: payload.invitation.showGallery,
        galleryLayout: payload.invitation.galleryLayout,
        galleryImages: payload.invitation.galleryImages,
        showStory: payload.invitation.showStory,
        storyTitle: payload.invitation.storyTitle,
        storyContent: payload.invitation.storyContent,
        storyImage: payload.invitation.storyImage,
        showProgram: payload.invitation.showProgram,
        programItems: payload.invitation.programItems,
        musicUrl: payload.invitation.musicUrl,
        showSeating: payload.invitation.showSeating,
        seatingRevealDate: payload.invitation.seatingRevealDate ? new Date(payload.invitation.seatingRevealDate) : null,
        showRegistry: payload.invitation.showRegistry,
        registryItems: payload.invitation.registryItems,
        registryAccounts: payload.invitation.registryAccounts,
        customColors: payload.invitation.customColors,
        customFonts: payload.invitation.customFonts,
        photoShape: payload.invitation.photoShape,
        layout: payload.invitation.layout,
        borderStyle: payload.invitation.borderStyle,
        programAlignment: payload.invitation.programAlignment,
        specialEffect: payload.invitation.specialEffect,
        showSplash: payload.invitation.showSplash,
        splashStyle: payload.invitation.splashStyle,
        splashSound: payload.invitation.splashSound,
        showParents: payload.invitation.showParents,
        requireMessageModeration: payload.invitation.requireMessageModeration,
        brideParents: payload.invitation.brideParents,
        groomParents: payload.invitation.groomParents,
        brideFather: payload.invitation.brideFather,
        brideMother: payload.invitation.brideMother,
        groomFather: payload.invitation.groomFather,
        groomMother: payload.invitation.groomMother,
        welcomeText: payload.invitation.welcomeText,
        eventTitle: payload.invitation.eventTitle,
        parentsText: payload.invitation.parentsText,
        programTitle: payload.invitation.programTitle,
        galleryTitle: payload.invitation.galleryTitle,
        messagesTitle: payload.invitation.messagesTitle,
        rsvpTitle: payload.invitation.rsvpTitle,
        seatingTitle: payload.invitation.seatingTitle,
        registryTitle: payload.invitation.registryTitle,
        splashIntro: payload.invitation.splashIntro,
        splashButton: payload.invitation.splashButton,
        rsvpDeadlineDate: payload.invitation.rsvpDeadlineDate ? new Date(payload.invitation.rsvpDeadlineDate) : null,
        isPaid: payload.invitation.isPaid,
        paidAt: payload.invitation.paidAt ? new Date(payload.invitation.paidAt) : null,
        tier: payload.invitation.tier,
        userId: payload.invitation.userId,
        createdAt: new Date(payload.invitation.createdAt),
        updatedAt: new Date(payload.invitation.updatedAt)
      }
    });

    // Tables
    for (const t of payload.tables) {
      await prisma.table.create({
        data: {
          id: t.id,
          name: t.name,
          capacity: t.capacity,
          invitationId: payload.invitation.id,
          createdAt: new Date(t.createdAt),
          updatedAt: new Date(t.updatedAt)
        }
      });
    }

    // Guests
    for (const g of payload.guests) {
      await prisma.guest.create({
        data: {
          id: g.id,
          name: g.name,
          phone: g.phone,
          count: g.count,
          status: g.status,
          invitationId: payload.invitation.id,
          tableId: g.tableId,
          createdAt: new Date(g.createdAt),
          updatedAt: new Date(g.updatedAt)
        }
      });
    }

    // Messages
    for (const m of payload.messages) {
      await prisma.message.create({
        data: {
          id: m.id,
          author: m.author,
          content: m.content,
          approved: m.approved,
          invitationId: payload.invitation.id,
          createdAt: new Date(m.createdAt),
          updatedAt: new Date(m.updatedAt)
        }
      });
    }

    // Payment
    if (payload.payment) {
      await prisma.payment.create({
        data: {
          id: payload.payment.id,
          userId: payload.invitation.userId,
          invitationId: payload.invitation.id,
          tier: payload.payment.tier,
          amount: payload.payment.amount,
          method: payload.payment.method,
          payerPhone: payload.payment.payerPhone,
          transactionRef: payload.payment.transactionRef,
          status: payload.payment.status,
          adminNote: payload.payment.adminNote,
          createdAt: new Date(payload.payment.createdAt),
          updatedAt: new Date(payload.payment.updatedAt)
        }
      });
    }
  } 
  else if (item.type === "GUEST") {
    // Recreate Guest
    const invExists = await prisma.invitation.findUnique({ where: { id: data.invitationId } });
    if (!invExists) throw new Error("Não é possível restaurar o convidado. O convite associado já não existe.");

    await prisma.guest.create({
      data: {
        id: data.id,
        name: data.name,
        phone: data.phone,
        count: data.count,
        status: data.status,
        invitationId: data.invitationId,
        tableId: data.tableId,
        createdAt: new Date(data.createdAt),
        updatedAt: new Date(data.updatedAt)
      }
    });
  } 
  else if (item.type === "TABLE") {
    // Recreate Table
    const invExists = await prisma.invitation.findUnique({ where: { id: data.invitationId } });
    if (!invExists) throw new Error("Não é possível restaurar a mesa. O convite associado já não existe.");

    await prisma.table.create({
      data: {
        id: data.id,
        name: data.name,
        capacity: data.capacity,
        invitationId: data.invitationId,
        createdAt: new Date(data.createdAt),
        updatedAt: new Date(data.updatedAt)
      }
    });
  } 
  else if (item.type === "MESSAGE") {
    // Recreate Message
    const invExists = await prisma.invitation.findUnique({ where: { id: data.invitationId } });
    if (!invExists) throw new Error("Não é possível restaurar a mensagem. O convite associado já não existe.");

    await prisma.message.create({
      data: {
        id: data.id,
        author: data.author,
        content: data.content,
        approved: data.approved,
        invitationId: data.invitationId,
        createdAt: new Date(data.createdAt),
        updatedAt: new Date(data.updatedAt)
      }
    });
  } else if (item.type === "FILE") {
    // No operation needed: the physical file remains in R2 storage
  }

  // Delete from recycle bin after successful restoration
  await prisma.deletedItem.delete({
    where: { id: deletedItemId }
  });

  return true;
}

/**
 * Permanently purges a soft-deleted item from the Recycle Bin and deletes any R2 storage assets.
 */
export async function purgeItem(deletedItemId: string) {
  const item = await prisma.deletedItem.findUnique({
    where: { id: deletedItemId }
  });

  if (!item) throw new Error("Item da lixeira não encontrado");

  const data = JSON.parse(item.payload);

  if (item.type === "USER") {
    const payload = data as DeletedPayloadUser;
    // Delete R2 assets for all invitations the user had
    for (const inv of payload.invitations) {
      await deleteInvitationAssets(inv);
    }
  } 
  else if (item.type === "INVITATION") {
    const payload = data as DeletedPayloadInvitation;
    // Delete R2 assets for this invitation
    await deleteInvitationAssets(payload.invitation);
  } else if (item.type === "FILE") {
    if (data.mockUrl) {
      await deleteR2Asset(data.mockUrl);
    }
  }

  // Delete Recycle Bin record
  await prisma.deletedItem.delete({
    where: { id: deletedItemId }
  });

  return true;
}
