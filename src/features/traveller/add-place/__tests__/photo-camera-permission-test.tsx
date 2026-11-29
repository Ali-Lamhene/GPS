import { act, fireEvent, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { AppState, Pressable, type AppStateStatus } from 'react-native';

import { playCue } from '@/services/feedback';
import { openLocationSettings } from '@/services/location';
import { renderWithProviders } from '@/testing/render-with-providers';

import { PhotoScreen } from '../photo-screen';

const mockRequestPermission = jest.fn();
const mockReadPermission = jest.fn();
let mockPermission = { granted: false, canAskAgain: true };

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), dismissTo: jest.fn() },
  useFocusEffect: (effect: () => void) => jest.requireActual('react').useEffect(effect, [effect]),
}));
jest.mock('@/services/street-photo', () => ({ findStreetPhoto: jest.fn(async () => undefined) }));
jest.mock('@/services/address-search', () => ({ reverseAddress: jest.fn(async () => undefined) }));
jest.mock('@/services/place-storage', () => ({ writePlacesFile: jest.fn() }));
jest.mock('@/services/location', () => ({ openLocationSettings: jest.fn() }));
jest.mock('@/services/feedback', () => ({ playCue: jest.fn() }));
jest.mock('expo-camera', () => ({
  CameraView: () => null,
  useCameraPermissions: () => [mockPermission, mockRequestPermission, mockReadPermission],
}));

/** The photo screen, and a button that renders it again, as a new permission answer does. */
function Rerendered() {
  const [, setCount] = useState(0);
  return (
    <>
      <PhotoScreen />
      <Pressable accessibilityLabel="render again" onPress={() => setCount((c) => c + 1)} />
    </>
  );
}

const ACTIONS = [
  { type: 'startPlace', source: 'position', point: [5.38, 43.3] },
  { type: 'setDraftIcon', icon: 'local_pharmacy' },
] as const;

describe('the camera permission, the system window alone (spec 039)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPermission = { granted: false, canAskAgain: true };
  });

  test('not given, Android can ask: the system window opens at once, no screen before it', async () => {
    await renderWithProviders(<PhotoScreen />, [...ACTIONS]);

    expect(mockRequestPermission).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('permission-intro-camera-ask')).toBeNull();
  });

  test('refused: the window does not come back by itself, only once per visit', async () => {
    await renderWithProviders(<Rerendered />, [...ACTIONS]);
    // Android answers with a new permission object, still refused and still askable.
    mockPermission = { granted: false, canAskAgain: true };
    await fireEvent.press(screen.getByLabelText('render again'));
    await act(async () => undefined);

    expect(mockRequestPermission).toHaveBeenCalledTimes(1);
  });

  test('already given: no window', async () => {
    mockPermission = { granted: true, canAskAgain: true };
    await renderWithProviders(<PhotoScreen />, [...ACTIONS]);

    expect(mockRequestPermission).not.toHaveBeenCalled();
  });

  test('refused, the greyed shutter is heard and asks again', async () => {
    await renderWithProviders(<PhotoScreen />, [...ACTIONS]);
    mockRequestPermission.mockClear();

    await fireEvent.press(screen.getByRole('button', { name: 'Prendre la photo' }));

    expect(playCue).toHaveBeenCalledWith('unavailable');
    expect(mockRequestPermission).toHaveBeenCalledTimes(1);
    expect(openLocationSettings).not.toHaveBeenCalled();
  });

  test('refused for good: no window, the greyed shutter opens the settings', async () => {
    mockPermission = { granted: false, canAskAgain: false };
    await renderWithProviders(<PhotoScreen />, [...ACTIONS]);
    expect(mockRequestPermission).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Prendre la photo' }));

    expect(playCue).toHaveBeenCalledWith('unavailable');
    expect(openLocationSettings).toHaveBeenCalledTimes(1);
    expect(mockRequestPermission).not.toHaveBeenCalled();
  });

  test('back from the settings: the permission is read again, the camera can light up', async () => {
    const listeners: ((state: AppStateStatus) => void)[] = [];
    const spy = jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      listeners.push(listener);
      return { remove: jest.fn() } as unknown as ReturnType<typeof AppState.addEventListener>;
    });
    mockPermission = { granted: false, canAskAgain: false };
    await renderWithProviders(<PhotoScreen />, [...ACTIONS]);

    await act(async () => listeners.forEach((listener) => listener('active')));

    expect(mockReadPermission).toHaveBeenCalled();
    spy.mockRestore();
  });
});
