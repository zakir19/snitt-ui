import { JsonViewer } from '@snitt-ui/react/json-viewer';

const response = {
  ok: false,
  status: 422,
  retryAfter: null,
  message:
    'The parcel could not be booked because the postcode 211 4 does not match the city Malmö. Correct the delivery address on order 1042 and book the parcel again.',
  'x-request-id': 'req_8f2k19ab',
  attempts: [1.2, 2.4],
  warnings: [],
  meta: {},
};

export default function JsonViewerResponse() {
  return <JsonViewer data={response} name="response" aria-label="Carrier response" defaultExpandedDepth={2} />;
}
