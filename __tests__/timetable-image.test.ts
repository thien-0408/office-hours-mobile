import { File } from 'expo-file-system';
import { getGeminiModel } from '../src/firebase/ai';
import { readTimetableImage } from '../src/features/schedule/scan/readTimetableImage';
import { toDtoRow, validateRow } from '../src/features/schedule/scan/rows';

jest.mock('expo-file-system', () => ({ File: jest.fn() }));
jest.mock('../src/firebase/ai', () => ({ getGeminiModel: jest.fn() }));

const generateContent = jest.fn();
const base64 = jest.fn();
const image = { uri: 'file:///timetable.png', mimeType: 'image/png' };

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(File).mockReturnValue({ size: 128, base64 } as unknown as File);
  jest.mocked(getGeminiModel).mockReturnValue({
    generateContent,
  } as unknown as ReturnType<typeof getGeminiModel>);
  base64.mockResolvedValue('encoded-image');
});

test('sends the image and returns dated rows and incomplete rows for review', async () => {
  generateContent.mockResolvedValue({
    response: {
      text: () => JSON.stringify([
        {
          dayOfWeek: 4, startTime: '07:30', endTime: '09:30',
          title: 'Lập trình di động', date: '10/12/2026', room: '306.B11', uncertain: false,
        },
        {
          dayOfWeek: 0, startTime: '', endTime: '12:00',
          title: 'Cơ sở dữ liệu', date: '?', room: '', uncertain: true,
        },
      ]),
    },
  });

  const [complete, incomplete] = await readTimetableImage(image);
  expect(generateContent).toHaveBeenCalledWith(
    expect.objectContaining({
      contents: [{
        role: 'user',
        parts: [
          { type: 'inlineData', inlineData: { mimeType: 'image/png', data: 'encoded-image' } },
          expect.objectContaining({ type: 'text' }),
        ],
      }],
      generationConfig: expect.objectContaining({ responseMimeType: 'application/json' }),
    }),
    { timeout: 45_000 },
  );
  expect(toDtoRow(complete)).toMatchObject({ date: '10/12/2026', day: 'Thứ 5' });
  expect(incomplete.confidence).toBe('low');
  expect(validateRow(incomplete)).toMatchObject({
    dayOfWeek: expect.any(String),
    date: expect.any(String),
    startTime: expect.any(String),
  });
});

test('rejects an oversized photo before reading or sending it', async () => {
  jest.mocked(File).mockReturnValue({ size: 9 * 1024 * 1024, base64 } as unknown as File);
  await expect(readTimetableImage(image)).rejects.toThrow('Ảnh tối đa 8 MB');
  expect(base64).not.toHaveBeenCalled();
  expect(generateContent).not.toHaveBeenCalled();
});

test('handles a readable image without timetable rows', async () => {
  generateContent.mockResolvedValue({ response: { text: () => '[]' } });
  await expect(readTimetableImage(image)).rejects.toThrow('Chưa đọc được dòng lịch nào');
});
