"use client";
import React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { type Invitation } from "@/lib/invitations";

interface PaymentStatusBannerProps {
  inv: Invitation;
  id: string;
}

export default function PaymentStatusBanner({ inv, id }: PaymentStatusBannerProps) {
  const [timeLeft, setTimeLeft] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (inv.gracePeriodInfo?.isActive) {
      setTimeLeft(inv.gracePeriodInfo.remainingMs);

      const interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev === null || prev <= 1000) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1000;
        });
      }, 1000);

      return () => clearInterval(interval);
    } else {
      setTimeLeft(null);
    }
  }, [inv.gracePeriodInfo?.isActive, inv.gracePeriodInfo?.remainingMs]);

  const formatTimeLeft = (ms: number) => {
    const totalSecs = Math.floor(ms / 1000);
    const hours = Math.floor(totalSecs / 3600);
    const minutes = Math.floor((totalSecs % 3600) / 60);
    const seconds = totalSecs % 60;
    
    if (hours > 0) {
      return `Restam ${hours}h e ${minutes}m`;
    }
    if (minutes > 0) {
      return `Restam ${minutes}m e ${seconds}s`;
    }
    return `Restam ${seconds}s`;
  };

  const getPaymentStatus = () => {
    if (inv.isPaid) {
      return {
        label: "Plano Ativo",
        color: "hsl(145 60% 45%)",
        bgColor: "hsl(145 60% 50%/0.08)",
        borderColor: "hsl(145 60% 50%/0.2)",
        tierLabel: inv.tier === "tier3" ? "Premium" : inv.tier === "tier2" ? "Standard" : "Básico",
        actionText: null,
        actionUrl: null,
      };
    }

    if (inv.payment) {
      if (inv.payment.status === "PENDING") {
        return {
          label: "Pagamento em Validação",
          color: "hsl(45 90% 50%)",
          bgColor: "hsl(45 90% 55%/0.08)",
          borderColor: "hsl(45 90% 55%/0.2)",
          tierLabel: inv.payment.tier === "tier3" ? "Premium" : inv.payment.tier === "tier2" ? "Standard" : "Básico",
          actionText: "Ver Detalhes",
          actionUrl: `/dashboard/${id}/upgrade`,
        };
      }
    }

    if (timeLeft !== null && timeLeft > 0) {
      return {
        label: "A explorar gratuitamente",
        color: "hsl(210 100% 55%)",
        bgColor: "hsl(210 100% 55%/0.08)",
        borderColor: "hsl(210 100% 55%/0.2)",
        tierLabel: formatTimeLeft(timeLeft),
        actionText: "Ativar Convite",
        actionUrl: `/dashboard/${id}/upgrade`,
      };
    }

    if (inv.payment && inv.payment.status === "REJECTED") {
      return {
        label: "Pagamento Rejeitado",
        color: "hsl(0 80% 55%)",
        bgColor: "hsl(0 80% 60%/0.08)",
        borderColor: "hsl(0 80% 60%/0.2)",
        tierLabel: inv.payment.tier === "tier3" ? "Premium" : inv.payment.tier === "tier2" ? "Standard" : "Básico",
        actionText: "Submeter Novamente",
        actionUrl: `/dashboard/${id}/upgrade`,
      };
    }

    return {
      label: "Convite por Ativar",
      color: "hsl(280 80% 55%)",
      bgColor: "hsl(280 80% 50%/0.08)",
      borderColor: "hsl(280 80% 50%/0.2)",
      tierLabel: "Demonstração",
      actionText: "Ativar Convite",
      actionUrl: `/dashboard/${id}/upgrade`,
    };
  };

  const status = getPaymentStatus();

  return (
    <div 
      style={{ 
        display: "flex", 
        justifyContent: "space-between", 
        alignItems: "center", 
        background: status.bgColor, 
        border: `1px solid ${status.borderColor}`, 
        borderRadius: "1.25rem", 
        padding: "0.875rem 1.25rem", 
        marginBottom: "1.5rem",
        flexWrap: "wrap",
        gap: "0.75rem"
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flex: 1, minWidth: 0 }}>
        <div 
          style={{ 
            width: "10px", 
            height: "10px",
            minWidth: "10px",
            borderRadius: "50%", 
            background: status.color,
            animation: !inv.isPaid && inv.payment?.status !== "PENDING" ? "pulse 2s infinite ease-in-out" : "none" 
          }} 
        />
        <span style={{ fontSize: "0.875rem", fontWeight: 500, color: "hsl(var(--fg2))", lineHeight: 1.4 }}>
          <strong style={{ color: "hsl(var(--fg))" }}>{status.label}</strong>
          {status.tierLabel && (
            <span> · <strong style={{ color: status.color }}>{status.tierLabel}</strong></span>
          )}
        </span>
      </div>
      {status.actionText && status.actionUrl && (
        <Link 
          href={status.actionUrl} 
          className="btn btn-primary" 
          style={{ 
            padding: "0.45rem 1.1rem", 
            fontSize: "0.82rem", 
            fontWeight: 700,
            color: "white",
            flexShrink: 0,
          }}
        >
          {status.actionText} <ChevronRight size={14} />
        </Link>
      )}
    </div>
  );
}
