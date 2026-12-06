import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  type GenerativeModel,
} from '@react-native-firebase/ai';
import {getApp} from '@react-native-firebase/app';
import {initializeAppCheck} from '@react-native-firebase/app-check';

let geminiModel: GenerativeModel | undefined;

export function getGeminiModel(): GenerativeModel {
  if (!geminiModel) {
    const app = getApp();
    const appCheck = initializeAppCheck(app, {
      provider: {
        providerOptions: {
          android: {provider: __DEV__ ? 'debug' : 'playIntegrity'},
        },
      },
    });
    const ai = getAI(app, {backend: new GoogleAIBackend(), appCheck});
    geminiModel = getGenerativeModel(ai, {model: 'gemini-3.5-flash-lite'});
  }

  return geminiModel;
}
