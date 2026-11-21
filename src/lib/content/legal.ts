/** Draft legal texts (EN/FR). Marked as drafts on every page until reviewed by ALA counsel. */
type Doc = { title: string; sections: [string, string[]][] };

export const LEGAL: Record<string, { en: Doc; fr: Doc }> = {
  terms: {
    en: { title: "Terms of use", sections: [
      ["1. Who we are", ["ATA Trade Hub is operated by American Liaison in Africa (ALA), Douala, Cameroon, as the digital platform of the Africa Trade Accelerator."]],
      ["2. What the platform does", ["The platform connects verified businesses, provides training, and helps members arrange trade services and finance. It is not a party to contracts between members, does not lend money and never holds member funds."]],
      ["3. Accounts", ["Registration is free. Trading access requires a paid plan, verification and staff approval. You must keep your company information accurate and your documents current."]],
      ["4. Acceptable use", ["Keep negotiations on the platform until the Deal Room stage.", "Do not ask counterparties to pay outside the platform.", "Do not post false product, certification or capacity information."]],
      ["5. Suspension", ["ALA may suspend accounts that break these terms or the membership rules. Suspended members are removed from listings and chat immediately."]],
      ["6. Liability", ["Verification reduces risk but does not guarantee performance. Members remain responsible for their own due diligence and contracts."]],
      ["7. Governing law", ["These terms are governed by the laws of the Republic of Cameroon, subject to review by counsel."]],
    ] },
    fr: { title: "Conditions d'utilisation", sections: [
      ["1. Qui sommes-nous", ["ATA Trade Hub est exploitée par American Liaison in Africa (ALA), Douala, Cameroun, en tant que plateforme numérique de l'Africa Trade Accelerator."]],
      ["2. Rôle de la plateforme", ["La plateforme met en relation des entreprises vérifiées, propose des formations et aide à organiser services commerciaux et financements. Elle n'est pas partie aux contrats entre membres, ne prête pas d'argent et ne détient jamais les fonds des membres."]],
      ["3. Comptes", ["L'inscription est gratuite. L'accès aux échanges exige une offre payée, une vérification et l'approbation du personnel. Vous devez tenir vos informations et documents à jour."]],
      ["4. Usage acceptable", ["Négociez sur la plateforme jusqu'à l'étape Deal Room.", "Ne demandez pas de paiement hors plateforme.", "Ne publiez pas d'informations fausses sur les produits, certifications ou capacités."]],
      ["5. Suspension", ["ALA peut suspendre les comptes qui enfreignent ces conditions ou les règles d'adhésion. Les membres suspendus sont retirés immédiatement des listes et de la messagerie."]],
      ["6. Responsabilité", ["La vérification réduit le risque mais ne garantit pas l'exécution. Chaque membre reste responsable de sa propre diligence et de ses contrats."]],
      ["7. Droit applicable", ["Ces conditions sont régies par le droit de la République du Cameroun, sous réserve de relecture juridique."]],
    ] },
  },
  privacy: {
    en: { title: "Privacy policy", sections: [
      ["What we collect", ["Account and company details, verification documents, messages, and usage data needed to run the platform."]],
      ["Why", ["To verify members, operate the marketplace, keep members safe, resolve disputes and meet legal obligations."]],
      ["Messages", ["Conversations are visible to the ATA trade desk for safety and dispute resolution. Every staff access is logged. Notifications never include message content."]],
      ["Documents", ["Verification documents are stored privately and readable only by your company and verification staff."]],
      ["Sharing", ["Deal packs are shared with financiers only with your explicit consent and only with those whose mandate matches."]],
      ["Analytics", ["We use privacy-friendly analytics only after you consent."]],
      ["Your rights", ["You may request access, correction or deletion of your data by contacting the trade desk."]],
    ] },
    fr: { title: "Politique de confidentialité", sections: [
      ["Ce que nous collectons", ["Les informations de compte et d'entreprise, les documents de vérification, les messages et les données d'usage nécessaires au fonctionnement."]],
      ["Pourquoi", ["Pour vérifier les membres, faire fonctionner la marketplace, protéger les membres, régler les litiges et respecter la loi."]],
      ["Messages", ["Les conversations sont visibles par le trade desk ATA pour la sécurité et le règlement des litiges. Chaque accès du personnel est consigné. Les notifications n'incluent jamais le contenu des messages."]],
      ["Documents", ["Les documents de vérification sont stockés en privé et lisibles uniquement par votre entreprise et le personnel de vérification."]],
      ["Partage", ["Les dossiers de financement ne sont partagés qu'avec votre accord explicite et uniquement avec les financeurs dont le mandat correspond."]],
      ["Mesure d'audience", ["Nous n'utilisons une mesure d'audience respectueuse de la vie privée qu'après votre consentement."]],
      ["Vos droits", ["Vous pouvez demander l'accès, la rectification ou la suppression de vos données auprès du trade desk."]],
    ] },
  },
  "membership-rules": {
    en: { title: "Membership rules", sections: [
      ["Approval before access", ["Payment alone never grants trading access. Every member is verified and approved by staff."]],
      ["Verification levels", ["Level 1 Registered, Level 2 Verified Business, Level 3 Inspected Supplier, Level 4 ATA-Certified Exporter. Expired documents pause the badge automatically."]],
      ["Communication", ["Contact details are masked until the Deal Room stage. Requests to pay outside the platform are flagged and reported to the trade desk."]],
      ["Conduct", ["Be accurate, respond in good faith and honour agreed terms. Breaches may lead to warnings, frozen threads or suspension."]],
    ] },
    fr: { title: "Règles d'adhésion", sections: [
      ["Approbation avant accès", ["Le paiement seul ne donne jamais accès aux échanges. Chaque membre est vérifié et approuvé par le personnel."]],
      ["Niveaux de vérification", ["Niveau 1 Inscrit, niveau 2 Entreprise vérifiée, niveau 3 Fournisseur inspecté, niveau 4 Exportateur certifié ATA. Les documents expirés suspendent automatiquement le badge."]],
      ["Communication", ["Les coordonnées sont masquées jusqu'à l'étape Deal Room. Les demandes de paiement hors plateforme sont signalées au trade desk."]],
      ["Conduite", ["Soyez exact, répondez de bonne foi et respectez les conditions convenues. Les manquements peuvent entraîner avertissements, gel des conversations ou suspension."]],
    ] },
  },
  complaints: {
    en: { title: "Complaints & disputes", sections: [
      ["How to complain", ["Use the Report button in any conversation, or contact the trade desk. Include the thread and what happened."]],
      ["What happens next", ["The trade desk acknowledges within two working days, reviews the thread (access is logged) and may warn, freeze or suspend."]],
      ["Escalation", ["If you disagree with the outcome, ask for review by an ALA manager not involved in the first decision."]],
    ] },
    fr: { title: "Réclamations et litiges", sections: [
      ["Comment se plaindre", ["Utilisez le bouton Signaler dans une conversation, ou contactez le trade desk, en précisant la conversation et les faits."]],
      ["La suite", ["Le trade desk accuse réception sous deux jours ouvrés, examine la conversation (accès consigné) et peut avertir, geler ou suspendre."]],
      ["Recours", ["En cas de désaccord, demandez un réexamen par un responsable d'ALA non impliqué dans la première décision."]],
    ] },
  },
};
