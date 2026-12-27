import { announce, notify, notifyAdmins } from './notify.js'

export function announceApplication({ user, businessName }) {
  return announce('partner application', () => notifyAdmins({
    type: 'partner_applied',
    title: 'New partner application',
    message: `${businessName} wants to become a partner.`,
    link: `/dashboard/admin/managers/${user}`,
  }))
}

export function announceApproval({ user, businessName }) {
  return announce('partner approved', () => notify({
    user,
    type: 'partner_approved',
    title: 'You are a CaterPro partner',
    message: `${businessName} is approved. You can add your packages now.`,
    link: '/dashboard/manager',
  }))
}

export function announceRefusal({ user }) {
  return announce('partner rejected', () => notify({
    user,
    type: 'partner_rejected',
    title: 'Partner application rejected',
    message: 'Open your application to read the reason. You can apply again.',
    link: '/become-a-partner',
  }))
}
