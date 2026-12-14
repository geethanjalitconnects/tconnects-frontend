// Skills offered in the candidate "Skills" dropdown (risk management and related fields).
// Candidates can still add a skill that isn't listed.
export const RISK_SKILLS = {
  "Core risk": [
    "Enterprise Risk Management (ERM)", "Risk Assessment", "Risk Identification", "Risk Register Maintenance",
    "Risk Appetite & Tolerance", "Key Risk Indicators (KRIs)", "Risk Control Self-Assessment (RCSA)",
    "Operational Risk", "Strategic Risk", "Reputational Risk", "Third-Party / Vendor Risk", "Business Continuity Planning (BCP)",
    "Disaster Recovery", "Crisis Management", "Scenario Analysis", "Stress Testing",
  ],
  "Financial risk": [
    "Credit Risk", "Market Risk", "Liquidity Risk", "Credit Appraisal", "Credit Scoring Models", "Basel III / IV",
    "IFRS 9 / ECL", "Value at Risk (VaR)", "ALM (Asset Liability Management)", "Collections & Recovery", "Portfolio Monitoring",
  ],
  "Fraud & financial crime": [
    "Fraud Risk Management", "Fraud Investigation", "Forensic Accounting", "AML (Anti-Money Laundering)", "KYC / CDD / EDD",
    "Transaction Monitoring", "Sanctions Screening", "PMLA Compliance", "Anti-Bribery & Corruption", "Background Verification",
    "Due Diligence",
  ],
  "Audit & compliance": [
    "Internal Audit", "Statutory Audit Support", "Internal Controls (ICFR)", "SOX Compliance", "Regulatory Compliance",
    "RBI Guidelines", "SEBI Regulations", "IRDAI Regulations", "Compliance Monitoring", "Policy & Procedure Writing",
    "Vendor Audit", "Process Audit", "Concurrent Audit", "Corporate Governance",
  ],
  "Cyber & information security": [
    "Cyber Risk", "Information Security", "ISO 27001", "IT General Controls (ITGC)", "Data Privacy (DPDP Act)", "GDPR",
    "Vulnerability Assessment", "Incident Response", "Security Operations (SOC)", "Cloud Security",
  ],
  "Security & safety": [
    "Physical Security", "Security Risk Assessment", "Loss Prevention", "Site Inspection", "Fire Safety", "Health & Safety (EHS)",
    "Supply Chain Security", "Executive Protection", "CCTV & Surveillance", "Investigations",
  ],
  "Frameworks & certifications": [
    "COSO", "ISO 31000", "NIST CSF", "COBIT", "CISA", "CIA", "CFE", "FRM", "PRM", "CRISC", "CISSP", "CAMS",
  ],
  "Tools & analytics": [
    "MS Excel (Advanced)", "Power BI", "Tableau", "SQL", "Python", "R", "SAS", "Data Analytics", "Risk Modelling",
    "GRC Tools (Archer / MetricStream)", "ACL / IDEA", "Report Writing", "Presentation Skills",
  ],
};

export const ALL_RISK_SKILLS = Object.values(RISK_SKILLS).flat();
