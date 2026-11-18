BIOLANE - Formulaire Partenariat V1

INSTALLATION:
1. Arreter npm run dev.
2. Executer le script BIOLANE_Formulaire_Partenariat_V1.ps1 avec PowerShell.
3. Relancer npm run dev et visiter http://localhost:3000/devenir-partenaire.

IMPORTANT:
- Le formulaire est integre visuellement et valide les donnees cote navigateur et serveur.
- Envoi reel: INACTIF tant que RESEND_API_KEY, PARTNERSHIP_FROM_EMAIL et PARTNERSHIP_TO_EMAIL ne sont pas definies dans .env.local.
- Ne pas utiliser des donnees personnelles reelles pour les essais avant validation de la politique de confidentialite.
- En production: verifier le domaine expediteur chez Resend et les conditions de protection des donnees. Le rate limiting en memoire est seulement une protection de base; prevoir un controle anti-spam durable cote infrastructure.
- Le front utilise fetch vers /api/partenariat. Le serveur ne repond "OK" qu'apres succes HTTP du fournisseur d'email. La livraison effective depend aussi du fournisseur et du destinataire.
- Sauvegardes automatiques des fichiers existants avant changement.
