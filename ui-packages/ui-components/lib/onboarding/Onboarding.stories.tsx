import { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { IntlProvider } from 'react-intl';

import { Onboarding, OnboardingLogic } from './';

// The tour only runs inside the Cloud Editor, behind a login, so this is the one
// place it can be looked at. Its six steps anchor to ids the Cloud Editor layout
// provides; the decorator stands in for that layout.
const stepTargets = [
  { id: 'association-node', label: 'Board' },
  { id: 'verify-and-upload', label: 'Verify and upload' },
  { id: 'serial-monitor', label: 'Serial monitor' },
  { id: 'Examples', label: 'Examples' },
  { id: 'libraries-and-reference', label: 'Libraries and reference' },
  { id: 'cs-sidebarroot-trigger', label: 'Sketchbook' },
];

const useOnboardingLogic: OnboardingLogic = () => {
  const [onboardingDone, setOnboardingDone] = useState(false);

  return {
    onboardingDone,
    setOnboardingDone,
    sketchName: 'my_sketch',
  };
};

const targetStyle: React.CSSProperties = {
  border: '1px dashed var(--border-default)',
  borderRadius: 4,
  color: 'var(--text-default)',
  padding: '8px 12px',
};

export default {
  title: 'Onboarding/Onboarding',
  component: Onboarding,
  parameters: { layout: 'fullscreen' },
  decorators: [
    // useI18n's no-provider fallback returns defaultMessage verbatim and drops
    // `values`, so without this the onboarding window shows a literal
    // {sketchName}. Like both apps, the provider carries no `messages`.
    (Story: React.FC): React.ReactElement => (
      <IntlProvider locale="en">
        <div
          style={{
            display: 'grid',
            gap: 24,
            gridTemplateColumns: 'repeat(3, 1fr)',
            height: '100vh',
            padding: 48,
            placeContent: 'center',
          }}
        >
          {stepTargets.map(({ id, label }) => (
            <div key={id} id={id} style={targetStyle}>
              {label}
            </div>
          ))}
          <Story />
        </div>
      </IntlProvider>
    ),
  ],
} as Meta<typeof Onboarding>;

export const Default: StoryObj<typeof Onboarding> = {
  args: { onboardingLogic: useOnboardingLogic },
};
