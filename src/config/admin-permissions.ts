export const adminPermissions={
 super_admin:['*'],
 admin:['users.read','users.suspend','users.reactivate','users.force_logout','users.change_role','users.edit_profile','users.resend_verification','users.restore','users.notes.write','users.export','orgs.read','orgs.edit','orgs.suspend','subscriptions.read','subscriptions.override','subscriptions.extend','subscriptions.cancel','payments.read','webhooks.read','webhooks.reprocess','jobs.retry','announcements.write','flags.write','alerts.manage','audit.read','audit.export','limits.override'],
 support:['users.read','users.force_logout','users.resend_verification','users.impersonate','users.notes.write','orgs.read'],
 finance:['payments.read','payments.reprocess','payments.claim_orphan','subscriptions.read','subscriptions.override','subscriptions.extend','subscriptions.cancel','audit.read'],
 analyst:['audit.read','audit.export','users.read','orgs.read','subscriptions.read','payments.read']
} as const;
export type AdminRole=keyof typeof adminPermissions;
export function hasPermission(role:AdminRole,permission:string):boolean{return adminPermissions[role].some(p=>p==='*'||p===permission)}
