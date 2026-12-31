import { ModelPicker, type Model } from '@snitt-ui/react/model-picker';

// Your app's own list. These names and prices are made up.
const models: Model[] = [
  {
    id: 'nord-large',
    name: 'Nord Large',
    provider: 'Nordlund',
    description: 'Long documents and careful work',
    abilities: ['Vision', 'Tools'],
    context: '200k context',
    price: '32 kr / 1M',
  },
  {
    id: 'nord-small',
    name: 'Nord Small',
    provider: 'Nordlund',
    description: 'Quick replies to customers',
    abilities: ['Tools'],
    context: '64k context',
    price: '4 kr / 1M',
  },
  {
    id: 'berg-writer',
    name: 'Berg Writer',
    provider: 'Berg Labs',
    description: 'Product texts in Swedish and English',
    abilities: ['Vision'],
    context: '128k context',
    price: '18 kr / 1M',
  },
  {
    id: 'berg-pro',
    name: 'Berg Pro',
    provider: 'Berg Labs',
    description: 'Not in your plan',
    context: '1M context',
    disabled: true,
  },
];

export default function ModelPickerBasic() {
  return <ModelPicker models={models} defaultValue="nord-large" defaultRecent={['nord-small']} />;
}
