"use client";
import { useState, useEffect } from "react";
import { Loader2, Save, Smartphone, Zap, Clock, History, Trash2 } from "lucide-react";

export function ConfigTab() {
  const [configForm, setConfigForm] = useState<Record<string, string>>({});
  const [configLoading, setConfigLoading] = useState(true);
  const [configSaving, setConfigSaving] = useState(false);
  const [configSaved, setConfigSaved] = useState(false);

  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);

  const [expiredCount, setExpiredCount] = useState(0);
  const [cleanupLoading, setCleanupLoading] = useState(true);
  const [cleaningInvites, setCleaningInvites] = useState(false);

  useEffect(() => {
    loadConfig();
    loadAuditLogs();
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
    if (!confirm(`Tem a certeza de que deseja eliminar permanentemente todos os ${expiredCount} convites com eventos realizados há mais de 30 dias? Esta ação é irreversível, removerá todos os convidados, mensagens, mesas, pagamentos e todos os ficheiros de média do Cloudflare R2 storage correspondentes!`)) {
      return;
    }

    setCleaningInvites(true);
    try {
      const res = await fetch("/api/admin/invitations/cleanup", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        alert(`${data.cleanedCount} convites antigos e respetivas mídias foram permanentemente eliminados!`);
        loadExpiredCount();
      } else {
        const err = await res.json();
        alert(err.error || "Ocorreu um erro ao limpar convites");
      }
    } catch (e) {
      alert("Erro de ligação ao servidor");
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

  const loadAuditLogs = async () => {
    setAuditLoading(true);
    try {
      const res = await fetch("/api/admin/config/audit");
      if (res.ok) {
        const data = await res.json();
        setAuditLogs(data.logs || []);
      }
    } catch (err) {
      console.error("Failed to load audit logs:", err);
    } finally {
      setAuditLoading(false);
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
        loadAuditLogs(); // Refresh logs after saving!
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

        {/* Histórico de Alterações */}
        <div style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem", padding: "1.75rem", marginTop: "1rem" }}>
          <h3 style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "0.35rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <History size={18} color="hsl(var(--p))" /> Histórico de Alterações (Audit Log)
          </h3>
          <p style={{ color: "hsl(var(--fg2))", fontSize: "0.82rem", marginBottom: "1.25rem" }}>Registo auditável em tempo real das alterações às configurações da plataforma.</p>
          
          {auditLoading ? (
            <div style={{ display: "flex", justifyContent: "center", padding: "2rem" }}>
              <Loader2 className="spin" size={24} style={{ color: "hsl(var(--p))" }} />
            </div>
          ) : auditLogs.length === 0 ? (
            <div style={{ textAlign: "center", padding: "2rem", color: "hsl(var(--fg2))", fontSize: "0.85rem", background: "hsl(var(--bg))", borderRadius: "1rem" }}>
              Nenhuma alteração registada até ao momento.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", maxHeight: 300, overflowY: "auto", paddingRight: "0.5rem" }}>
              {auditLogs.map((log: any) => {
                const dateStr = new Date(log.createdAt).toLocaleString("pt-PT");
                
                const keyMap: Record<string, string> = {
                  mpesa_number: "Número M-Pesa",
                  emola_number: "Número e-Mola",
                  mkesh_number: "Número mKesh",
                  mpesa_name: "Titular de Pagamento",
                  price_tier1: "Preço Plano Básico",
                  price_tier2: "Preço Plano Standard",
                  price_tier3: "Preço Plano Premium",
                  tier1_max_guests: "Máx Convidados Básico",
                  tier2_max_guests: "Máx Convidados Standard",
                  grace_period_hours: "Horas Período de Graça",
                  support_email: "Email de Suporte",
                  support_msisdn: "Telefone de Suporte",
                  admin_notify_emails: "Emails para Administração",
                  accounting_notify_emails: "Emails para Contabilidade"
                };
                const friendlyKey = keyMap[log.key] || log.key;

                const formatValue = (k: string, val: string | null) => {
                  if (val === null) return "Vazio";
                  if (k.startsWith("price_")) {
                    return `${(parseInt(val) / 100).toFixed(2)} MT`;
                  }
                  return val;
                };

                const valOld = formatValue(log.key, log.oldValue);
                const valNew = formatValue(log.key, log.newValue);

                return (
                  <div key={log.id} style={{ background: "hsl(var(--bg))", border: "1px solid hsl(var(--border))", borderRadius: "1rem", padding: "1rem", fontSize: "0.85rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.4rem", flexWrap: "wrap", gap: "0.5rem" }}>
                      <span style={{ fontWeight: 700, color: "hsl(var(--p))" }}>{friendlyKey}</span>
                      <span style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))" }}>{dateStr}</span>
                    </div>
                    <div style={{ color: "hsl(var(--fg))", marginBottom: "0.25rem" }}>
                      Alterado de <strong style={{ color: "hsl(var(--error))", textDecoration: "line-through", padding: "0 0.2rem" }}>{valOld}</strong> para <strong style={{ color: "hsl(145 60% 40%)", padding: "0 0.2rem" }}>{valNew}</strong>
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))" }}>
                      Por: <strong>{log.userName}</strong> ({log.userPhone})
                    </div>
                  </div>
                );
              })}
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
                onClick={handleCleanupInvites}
                disabled={cleaningInvites}
              >
                {cleaningInvites ? <Loader2 className="spin" size={14} /> : <Trash2 size={14} />}
                Limpar Convites Expirados
              </button>
            )}
          </div>
        )}
      </div>

    </div>
  );
}
