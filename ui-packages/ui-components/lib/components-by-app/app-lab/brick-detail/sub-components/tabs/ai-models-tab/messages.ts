import { defineMessages } from 'react-intl';

export const messages = defineMessages({
  inUse: {
    id: 'aiModelsTable.inUse',
    defaultMessage: 'In use',
    description: 'Status of the AI model configured on this app brick',
  },
  openInEdgeImpulse: {
    id: 'aiModelsTable.openInEdgeImpulse',
    defaultMessage: 'Open in Edge Impulse',
    description:
      'Link to the model project or selected impulse in Edge Impulse Studio',
  },
  openOnHuggingFace: {
    id: 'aiModelsTable.openOnHuggingFace',
    defaultMessage: 'Open on Hugging Face',
    description: 'Link to the model repository on Hugging Face',
  },
  openOnQualcommAiHub: {
    id: 'aiModelsTable.openOnQualcommAiHub',
    defaultMessage: 'Open on Qualcomm AI Hub',
    description: 'Link to the model page on Qualcomm AI Hub',
  },
  openOnGitHub: {
    id: 'aiModelsTable.openOnGitHub',
    defaultMessage: 'Open on GitHub',
    description: 'Link to the model repository on GitHub',
  },
  openReadmeOnGitHub: {
    id: 'aiModelsTable.openReadmeOnGitHub',
    defaultMessage: 'Open README on GitHub',
    description: 'Link to an available model README on GitHub',
  },
  description: {
    id: 'aiModelsTable.description',
    defaultMessage: 'Description',
    description: 'Description section in the model information panel',
  },
  source: {
    id: 'aiModelsTable.source',
    defaultMessage: 'Source',
    description: 'Source column and model information popover',
  },
  imageResolution: {
    id: 'aiModelsTable.imageResolution',
    defaultMessage: 'Image resolution',
    description: 'Image resolution in the model information popover',
  },
  selectModel: {
    id: 'aiModelsTable.selectModel',
    defaultMessage: 'Select model',
    description: 'Heading of the selectable model table',
  },
  availableModels: {
    id: 'aiModelsTable.availableModels',
    defaultMessage: 'Available models',
    description: 'Heading of the model table in Bricks Manager',
  },
  model: {
    id: 'aiModelsTable.model',
    defaultMessage: 'Model',
    description: 'Model name column',
  },
  runtime: {
    id: 'aiModelsTable.runtime',
    defaultMessage: 'Runtime',
    description: 'Model runtime column',
  },
  publisher: {
    id: 'aiModelsTable.publisher',
    defaultMessage: 'Publisher',
    description: 'Model publisher column',
  },
  acceleration: {
    id: 'aiModelsTable.acceleration',
    defaultMessage: 'Acceleration',
    description: 'Hardware acceleration in the model information popover',
  },
  accelerationNpu: {
    id: 'aiModelsTable.accelerationNpu',
    defaultMessage: 'NPU',
    description:
      'Neural processing unit, the hardware that accelerates the model',
  },
  impulseLabel: {
    id: 'aiModelsTable.impulseLabel',
    defaultMessage: 'Impulse',
    description:
      'Impulse selected in the table, in the model information popover',
  },
  size: {
    id: 'aiModelsTable.size',
    defaultMessage: 'Size',
    description: 'Model size column',
  },
  actions: {
    id: 'aiModelsTable.actions',
    defaultMessage: 'Actions',
    description: 'Accessible heading for the model action column',
  },
  empty: {
    id: 'aiModelsTable.empty',
    defaultMessage: 'No models available',
    description: 'Empty model table',
  },
  modelCard: {
    id: 'aiModelsTable.modelCard',
    defaultMessage: 'Model card: {model}',
    description: 'Accessible name of the model information popover trigger',
  },
  modelCardTooltip: {
    id: 'aiModelsTable.modelCardTooltip',
    defaultMessage: 'Model card',
    description: 'Tooltip on the button that opens the model information',
  },
  download: {
    id: 'aiModelsTable.download',
    defaultMessage: 'Download {model}',
    description: 'Accessible name of the model download button',
  },
  update: {
    id: 'aiModelsTable.update',
    defaultMessage: 'Update {model}',
    description: 'Accessible name of the model update button',
  },
  updateLabel: {
    id: 'aiModelsTable.updateLabel',
    defaultMessage: 'Update',
    description: 'Model update button',
  },
  options: {
    id: 'aiModelsTable.options',
    defaultMessage: 'Options for {model}',
    description: 'Accessible name of the model options menu',
  },
  uninstall: {
    id: 'aiModelsTable.uninstall',
    defaultMessage: 'Uninstall',
    description: 'Model uninstall action',
  },
  impulse: {
    id: 'aiModelsTable.impulse',
    defaultMessage: 'Impulse for {model}',
    description: 'Accessible name of the impulse selector',
  },
  downloadNeeded: {
    id: 'aiModelsTable.downloadNeeded',
    defaultMessage: 'Download needed',
    description:
      'Marker next to an impulse that is not installed, in the impulse selector options',
  },
  addModel: {
    id: 'aiModelsTable.addModel',
    defaultMessage: 'Add model',
    description: 'Menu for importing or training models',
  },
  modelNotInstalled: {
    id: 'aiModelsTable.modelNotInstalled',
    defaultMessage:
      'Model in use is not installed. Download it again to run the example.',
    description:
      'Warning tooltip for the model configured in an example or release app when it is not installed',
  },
  modelNotInstalledInApp: {
    id: 'aiModelsTable.modelNotInstalledInApp',
    defaultMessage:
      'Model in use is not installed. Download it again or select another model to run the App.',
    description:
      'Warning tooltip for the model configured in a user app when it is not installed',
  },
  downloadToSelect: {
    id: 'aiModelsTable.downloadToSelect',
    defaultMessage: 'Download model to select.',
    description:
      'Tooltip on the selection radio of a model that is not installed',
  },
  missingImpulse: {
    id: 'aiModelsTable.missingImpulse',
    defaultMessage: 'Missing impulse',
    description:
      'Warning tooltip for an Edge Impulse model that has no impulse to download',
  },
  downloading: {
    id: 'aiModelsTable.downloading',
    defaultMessage: 'Downloading…',
    description: 'Model download in progress, shown in the table row',
  },
  downloadingProgress: {
    id: 'aiModelsTable.downloadingProgress',
    defaultMessage: 'Downloading ({progress}%)',
    description:
      'Model download in progress, shown in the table row with the reported percentage',
  },
  stopDownload: {
    id: 'aiModelsTable.stopDownload',
    defaultMessage: 'Stop downloading {model}',
    description: 'Accessible label and tooltip of the stop download button',
  },
  lowSpace: {
    id: 'aiModelsTable.lowSpace',
    defaultMessage: 'Available: {available, number} GB (low space)',
    description:
      'Warning showing estimated free disk space after installing the model',
  },
  insufficientSpace: {
    id: 'aiModelsTable.insufficientSpace',
    defaultMessage: 'Available: {available, number} GB, not enough space',
    description:
      'Error showing current free disk space when the model cannot fit',
  },
});
