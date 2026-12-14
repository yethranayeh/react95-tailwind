import './manager.css';
import './theme-picker/register';

import { addons } from 'storybook/manager-api';
import theme from './theme';

addons.setConfig({
  theme
});
