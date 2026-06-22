"use client";
import { useState, useEffect } from "react";
import { Loader2, Save, Smartphone, Zap, Clock, Trash2, AlertTriangle } from "lucide-react";
import { useToast } from "@/components/ui/Toast";

export function ConfigTab() {
  const { success, error } = useToast();
  const [configForm, setConfigForm] = useState<Record<string, string>>({});
  const [configLoading, setConfigLoading] = useState(true);
  const [configSaving, setConfigSaving] = useState(false);
  const [configSaved, setConfigSaved] = useState(false);

  const [expiredCount, setExpiredCount] = useState(0);
  const [cleanupLoading, setCleanupLoading] = useState(true);
  const [cleaningInvites, setCleaningInvites] = useState(false);
  const [showCleanupConfirmation, setShowCleanupConfirmation] = useState(false);

  useEffect(() => {
    loadConfig();
    loadExpiredCount();
  }, []);

  const loadExpiredCount = async () => {
    setCleanupLoading(true);
    try {
      const res = await fetch("/api/admin/invitations/cleanup");
      if (res.ok) {
        const data = await res.json();
        setExpiredCount(data.count);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setCleanupLoading(false);
    }
  };

  const handleCleanupInvites = async () => {
    if (expiredCount === 0) return;

    setCleaningInvites(true);
    try {
      const res = await fetch("/api/admin/invitations/cleanup", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        success(`${data.cleanedCount} convites antigos e respetivas mídias foram permanentemente eliminados!`);
        setShowCleanupConfirmation(false);
        loadExpiredCount();
      } else {
        const err = await res.json();
        error(err.error || "Ocorreu um erro ao limpar convites");
      }
    } catch (e) {
      error("Erro de ligação ao servidor");
    } finally {
      setCleaningInvites(false);
    }
  };

  const loadConfig = async () => {
    setConfigLoading(true);
    try {
      const res = await fetch("/api/admin/config");
      if (res.ok) setConfigForm(await res.json());
    } catch (err) {
      console.error("Failed to load config:", err);
    } finally {
      setConfigLoading(false);
    }
  };


  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfigSaving(true);
    setConfigSaved(false);
    try {
      const res = await fetch("/api/admin/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(configForm)
      });
      if (res.ok) {
        setConfigSaved(true);
        setTimeout(() => setConfigSaved(false), 3000);
      }
    } catch (err) {
      console.error("Config save failed:", err);
    } finally {
      setConfigSaving(false);
    }
  };

  if (configLoading) {
    return (
      <div className="anim-up" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "30vh", gap: "1rem" }}>
        <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
      </div>
    );
  }

  return (
    <div className="anim-up">
      <form onSubmit={handleSaveConfig} style={{ display: "flex", flexDirection: "column", gap: "2rem", maxWidth: 640 }}>
        {/* Payment numbers */}
        <div style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem", padding: "1.75rem" }}>
          <h3 style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "0.35rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Smartphone size={18} color="hsl(var(--p))" /> Números de Pagamento
          </h3>
          <p style={{ color: "hsl(var(--fg2))", fontSize: "0.82rem", marginBottom: "1.25rem" }}>Números que os casais usarão para enviar o pagamento. Deixe em branco para ocultar a opção.</p>
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {[
              { key: "mpesa_number", label: "Número M-Pesa" },
              { key: "emola_number", label: "Número e-Mola" },
              { key: "mkesh_number", label: "Número mKesh" },
              { key: "mpesa_name", label: "Nome do Titular (ex: Vitana RSVP)" },
            ].map(field => (
              <div key={field.key} className="field">
                <label className="label">{field.label}</label>
                <input type="text" className="input" value={configForm[field.key] || ""} onChange={e => setConfigForm(p => ({ ...p, [field.key]: e.target.value }))} />
              </div>
            ))}
          </div>
        </div>

        {/* Tier prices */}
        <div style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem", padding: "1.75rem" }}>
          <h3 style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "0.35rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Zap size={18} color="hsl(var(--p))" /> Planos e Preços
          </h3>
          <p style={{ color: "hsl(var(--fg2))", fontSize: "0.82rem", marginBottom: "1.25rem" }}>Defina o número máximo de convidados e o preço em MZN para cada plano.</p>
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            {[
              { priceKey: "price_tier1", maxKey: "tier1_max_guests", label: "Plano Básico" },
              { priceKey: "price_tier2", maxKey: "tier2_max_guests", label: "Plano Standard" },
              { priceKey: "price_tier3", maxKey: null, label: "Plano Premium (ilimitado)" },
            ].map(tier => (
              <div key={tier.priceKey} style={{ background: "hsl(var(--bg))", borderRadius: "1rem", padding: "1rem", display: "flex", gap: "1rem", alignItems: "flex-end", flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: 140 }}>
                  <div style={{ fontSize: "0.85rem", fontWeight: 700, marginBottom: "0.5rem" }}>{tier.label}</div>
                  <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                    <div className="field" style={{ flex: 1, minWidth: 120, margin: 0 }}>
                      <label className="label">Preço (MZN)</label>
                      <input
                        type="number" className="input" min="0" step="50"
                        value={Math.round(parseInt(configForm[tier.priceKey] || "0") / 100)}
                        onChange={e => setConfigForm(p => ({ ...p, [tier.priceKey]: String(parseInt(e.target.value) * 100 || 0) }))}
                      />
                    </div>
                    {tier.maxKey && (
                      <div className="field" style={{ flex: 1, minWidth: 100, margin: 0 }}>
                        <label className="label">Máx. Convidados</label>
                        <input
                          type="number" className="input" min="1"
                          value={configForm[tier.maxKey] || ""}
                          onChange={e => setConfigForm(p => ({ ...p, [tier.maxKey!]: e.target.value }))}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Grace period */}
        <div style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem", padding: "1.75rem" }}>
          <h3 style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "0.35rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Clock size={18} color="hsl(var(--p))" /> Período de Graça
          </h3>
          <p style={{ color: "hsl(var(--fg2))", fontSize: "0.82rem", marginBottom: "1.25rem" }}>Número de horas após a criação do convite durante as quais o convite é acessível gratuitamente (modo pré-visualização). Coloque 0 para desativar.</p>
          <div className="field">
            <label className="label">Horas de graça (0 = desativado)</label>
            <input type="number" className="input" min="0" max="168" value={configForm.grace_period_hours || "24"} onChange={e => setConfigForm(p => ({ ...p, grace_period_hours: e.target.value }))} style={{ maxWidth: 200 }} />
          </div>
        </div>

        {/* Support Contacts */}
        <div style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem", padding: "1.75rem" }}>
          <h3 style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "0.35rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Smartphone size={18} color="hsl(var(--p))" /> Contactos de Suporte
          </h3>
          <p style={{ color: "hsl(var(--fg2))", fontSize: "0.82rem", marginBottom: "1.25rem" }}>Estes contactos serão apresentados aos utilizadores e nos recibos de pagamento.</p>
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div className="field">
              <label className="label">Email de Suporte</label>
              <input type="email" className="input" placeholder="ex: suporte@vitana.co.mz" value={configForm.support_email || ""} onChange={e => setConfigForm(p => ({ ...p, support_email: e.target.value }))} />
            </div>
            <div className="field">
              <label className="label">Telefone/WhatsApp de Suporte</label>
              <input type="text" className="input" placeholder="ex: +258 84 123 4567" value={configForm.support_msisdn || ""} onChange={e => setConfigForm(p => ({ ...p, support_msisdn: e.target.value }))} />
            </div>
          </div>
        </div>

        {/* Email Alerts Configuration */}
        <div style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem", padding: "1.75rem" }}>
          <h3 style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "0.35rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Save size={18} color="hsl(var(--p))" /> Notificações do Sistema
          </h3>
          <p style={{ color: "hsl(var(--fg2))", fontSize: "0.82rem", marginBottom: "1.25rem" }}>Defina os destinatários dos alertas automáticos (como novos registos ou pagamentos a aguardar aprovação).</p>
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div className="field">
              <label className="label">Emails dos Administradores (recebem todas as notificações)</label>
              <input type="text" className="input" placeholder="ex: admin@vitana.rsvp, geral@vitana.rsvp" value={configForm.admin_notify_emails || ""} onChange={e => setConfigForm(p => ({ ...p, admin_notify_emails: e.target.value }))} />
            </div>
            <div className="field">
              <label className="label">Emails dos Contabilistas (recebem apenas alertas de pagamentos)</label>
              <input type="text" className="input" placeholder="ex: contabilidade@vitana.rsvp, financas@vitana.rsvp" value={configForm.accounting_notify_emails || ""} onChange={e => setConfigForm(p => ({ ...p, accounting_notify_emails: e.target.value }))} />
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginTop: "1rem", flexWrap: "wrap" }}>
          <button type="submit" className="btn btn-primary" style={{ color: "white", padding: "1rem 2rem", display: "flex", alignItems: "center", gap: "0.5rem" }} disabled={configSaving}>
            {configSaving ? <Loader2 className="spin" size={16} /> : <Save size={16} />}
            Guardar Configurações
          </button>
          {configSaved && (
            <div className="anim-up" style={{ background: "hsl(145 60% 50%/0.1)", border: "1px solid hsl(145 60% 50%/0.3)", borderRadius: "999px", padding: "0.5rem 1rem", fontSize: "0.85rem", color: "hsl(145 60% 40%)", fontWeight: 600, display: "flex", alignItems: "center", gap: "0.5rem" }}>
              ✅ Guardado com sucesso!
            </div>
          )}
        </div>

      </form>

      {/* Maintenance Section */}
      <div style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem", padding: "1.75rem", marginTop: "2rem", maxWidth: 640 }}>
        <h3 style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "0.35rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Trash2 size={18} style={{ color: "hsl(var(--error))" }} /> Limpeza e Manutenção
        </h3>
        <p style={{ color: "hsl(var(--fg2))", fontSize: "0.82rem", marginBottom: "1.25rem" }}>
          Remova permanentemente convites antigos cujos eventos já foram realizados há mais de 30 dias para liberar espaço no banco de dados e Cloudflare R2 storage.
        </p>
        
        {cleanupLoading ? (
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", color: "hsl(var(--fg2))" }}>
            <Loader2 className="spin" size={14} />
            <span>Procurando convites expirados...</span>
          </div>
        ) : (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
            <div style={{ fontSize: "0.85rem", color: "hsl(var(--fg))" }}>
              Encontrados: <strong style={{ color: expiredCount > 0 ? "hsl(var(--error))" : "hsl(var(--fg2))" }}>{expiredCount} convites expirados</strong> (+30 dias pós-evento).
            </div>
            {expiredCount > 0 && (
              <button
                type="button"
                className="btn"
                style={{ 
                  background: "hsl(var(--error))", 
                  color: "white", 
                  border: "none", 
                  fontSize: "0.85rem",
                  padding: "0.5rem 1rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.35rem"
                }}
                onClick={() => setShowCleanupConfirmation(true)}
                disabled={cleaningInvites}
              >
                {cleaningInvites ? <Loader2 className="spin" size={14} /> : <Trash2 size={14} />}
                Limpar Convites Expirados
              </button>
            )}
          </div>
        )}
      </div>

      {/* Cleanup Confirmation Modal */}
      {showCleanupConfirmation && (
        <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
          <div className="glass modal-container" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "2.5rem", maxWidth: 450, width: "100%", textAlign: "center" }}>
            <div style={{ width: "4rem", height: "4rem", borderRadius: "50%", background: "hsl(0 80% 60%/0.1)", color: "hsl(0 80% 60%)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem auto" }}>
              <AlertTriangle size={32} />
            </div>
            <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.5rem", fontWeight: 700, marginBottom: "0.5rem" }}>Aviso Irreversível</h3>
            <p style={{ color: "hsl(var(--fg2))", fontSize: "0.95rem", marginBottom: "2.5rem" }}>
              Tem a certeza de que deseja eliminar permanentemente todos os <strong>{expiredCount} convites expirados</strong>? Esta ação é irreversível e removerá todos os convidados, mensagens, mesas, pagamentos e todos os ficheiros de média correspondentes do R2 storage!
            </p>
            <div style={{ display: "flex", gap: "1rem" }}>
              <button onClick={() => setShowCleanupConfirmation(false)} className="btn btn-ghost" style={{ flex: 1 }} disabled={cleaningInvites}>
                Cancelar
              </button>
              <button onClick={handleCleanupInvites} className="btn" style={{ flex: 1, background: "hsl(0 80% 60%)", color: "white", border: "none" }} disabled={cleaningInvites}>
                {cleaningInvites ? <Loader2 className="spin" size={16} /> : "Sim, Eliminar Tudo"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
