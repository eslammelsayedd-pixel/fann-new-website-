// The base Organization schema is shared. The stand service page lists the public
// phone but does not advertise Sales email while that mailbox is inaccessible.
export const ORGANIZATION_SCHEMA_ID = 'fann-organization-schema';
const SALES_EMAIL = 'sales@fann.ae';

export function setStandPageOrganizationEmail(json, showEmail) {
  const schema = JSON.parse(json);
  const contact = schema['@graph']?.find(node => node['@id'] === 'https://fann.ae/#organization')?.contactPoint;
  if (!contact || contact.contactType !== 'Sales') return json;
  if (showEmail && !contact.email) contact.email = SALES_EMAIL;
  else if (!showEmail && contact.email === SALES_EMAIL) delete contact.email;
  else return json;
  return JSON.stringify(schema).replace(/</g, '\\u003c');
}
