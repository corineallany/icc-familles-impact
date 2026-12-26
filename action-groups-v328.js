/* Catalogue central des droits — doit être chargé avant app.js et les écrans Paramètres. */
var ACTION_GROUPS = [
 ['Accueil & pilotage',[
  ['dashboard.view','Voir le tableau de bord'],
  ['pilotage.fi.view','Voir le pilotage FI'],
  ['pilotage.fij.view','Voir le pilotage FIJ'],
  ['prayer.pilotage.view','Voir le suivi global de formation à la prière']
 ]],
 ['FI & FIJ',[
  ['fi.view','Voir les FI'],
  ['fi.create','Créer une FI'],
  ['fi.edit','Modifier une FI'],
  ['fi.lifecycle','Suspendre, fermer ou réactiver une FI'],
  ['fi.leadership','Gérer le pilote et les copilotes des FI'],
  ['fij.view','Voir les FIJ'],
  ['fij.create','Créer une FIJ'],
  ['fij.edit','Modifier une FIJ'],
  ['fij.lifecycle','Suspendre, fermer ou réactiver une FIJ'],
  ['fij.leadership','Gérer le pilote et les copilotes des FIJ']
 ]],
 ['Membres',[
  ['members.view','Voir les membres'],
  ['members.create','Ajouter un membre'],
  ['members.edit','Modifier une fiche membre'],
  ['members.transfer','Transférer ou redistribuer un membre'],
  ['members.archive','Archiver un membre'],
  ['members.restore','Restaurer un membre archivé'],
  ['members.delete','Supprimer définitivement un membre']
 ]],
 ['Planning & rencontres',[
  ['meetings.fi.view','Voir les rencontres FI'],
  ['meetings.fi.manage','Créer, modifier, reporter ou annuler une rencontre FI'],
  ['meetings.fi.theme','Renseigner ou modifier le thème d’une rencontre FI'],
  ['meetings.fij.view','Voir les rencontres FIJ'],
  ['meetings.fij.manage','Créer, modifier, reporter ou annuler une rencontre FIJ'],
  ['meetings.fij.theme','Renseigner ou modifier le thème d’une rencontre FIJ'],
  ['programs.view','Voir les programmes rattachés au planning'],
  ['programs.manage','Créer, modifier ou annuler un programme'],
  ['prayer.program.reporting','Faire le reporting détaillé d’un programme de prière']
 ]],
 ['Présences',[
  ['attendance.fi.manage','Renseigner les présences FI'],
  ['attendance.fij.manage','Renseigner les présences FIJ']
 ]],
 ['Reporting & suivi',[
  ['reporting.fi.view','Voir les reportings FI'],
  ['reporting.fi.create','Créer ou modifier un reporting FI'],
  ['reporting.fi.signal_followup','Signaler un besoin de suivi dans un reporting FI'],
  ['reporting.fi.followup','Voir et traiter les suivis FI'],
  ['reporting.fij.view','Voir les reportings FIJ'],
  ['reporting.fij.create','Créer ou modifier un reporting FIJ'],
  ['reporting.fij.signal_followup','Signaler un besoin de suivi dans un reporting FIJ'],
  ['reporting.fij.followup','Voir et traiter les suivis FIJ'],
  ['followups.manage','Gérer les suivis centralisés']
 ]],
 ['Notifications',[
  ['notifications.reporting.remind','Envoyer une relance de reporting']
 ]],
 ['Paramètres & administration',[
  ['settings.view','Accéder aux paramètres'],
  ['settings.schedule','Modifier les horaires, saisons et calendriers'],
  ['settings.roles','Attribuer ou modifier les rôles'],
  ['settings.permissions','Modifier les droits et permissions'],
  ['settings.notifications','Configurer les notifications'],
  ['settings.exceptions','Gérer les exceptions d’accès']
 ]]
];