const webhookUrl = import.meta.env.VITE_NOTIFICATION_WEBHOOK_URL

function normalizePhone(phone = '') {
  return String(phone).replace(/[^\d+]/g, '')
}

export function buildPickupEmailBody({ load, pickupForm, pickupFiles }) {
  return [
    `Load ${load.id} has been picked up from the shipper.`,
    '',
    `Broker: ${load.broker || 'N/A'}`,
    `Driver: ${load.driver || 'N/A'}`,
    `Pickup: ${load.pickup || load.shipperAddress || 'N/A'}`,
    `Delivery: ${load.delivery || load.receiverAddress || 'N/A'}`,
    `Loaded By: ${pickupForm.loadedByName || 'N/A'}`,
    `Pickup Notes: ${pickupForm.pickupNotes || 'None'}`,
    '',
    'Proof of pickup files:',
    ...pickupFiles.map((item) => `- ${item.label}: ${item.downloadURL || item.fileName || 'attached in app'}`),
  ].join('\n')
}

export function buildDeliveryEmailBody({ load, deliveryForm, deliveryFiles }) {
  return [
    `Load ${load.id} has been delivered to the receiver.`,
    '',
    `Broker: ${load.broker || 'N/A'}`,
    `Driver: ${load.driver || 'N/A'}`,
    `Receiver: ${deliveryForm.receiverName || 'N/A'}`,
    `Delivery Notes: ${deliveryForm.deliveryNotes || 'None'}`,
    '',
    'Proof of delivery files:',
    ...deliveryFiles.map((item) => `- ${item.label}: ${item.downloadURL || item.fileName || 'attached in app'}`),
  ].join('\n')
}

export async function sendBrokerNotification({ type, load, subject, body, attachments = [], meta = {} }) {
  if (webhookUrl) {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type,
        subject,
        body,
        brokerEmail: load.brokerEmail || '',
        brokerPhone: load.brokerPhone || '',
        loadId: load.id,
        broker: load.broker || '',
        attachments,
        meta,
      }),
    })

    if (!response.ok) {
      throw new Error(`Notification webhook failed with status ${response.status}`)
    }

    return { mode: 'webhook' }
  }

  const mailtoLink = load.brokerEmail
    ? `mailto:${encodeURIComponent(load.brokerEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    : ''
  const smsBody = `${subject}\n\n${body}`
  const smsLink = load.brokerPhone
    ? `sms:${normalizePhone(load.brokerPhone)}?body=${encodeURIComponent(smsBody)}`
    : ''

  return { mode: 'manual', mailtoLink, smsLink }
}
