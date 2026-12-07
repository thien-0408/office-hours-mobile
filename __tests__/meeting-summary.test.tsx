import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Button, Field } from '../src/components';
import { MeetingRecordScreen } from '../src/features/review/screens/MeetingRecordScreen';

const mockMutate = jest.fn();
const mockGenerateContent = jest.fn();

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ goBack: jest.fn() }),
  useRoute: () => ({ params: { bookingId: 'booking-1' } }),
}));

jest.mock('../src/api/hooks', () => ({
  useBooking: () => ({
    data: {
      studentId: 'student-1',
      studentName: 'Trần Bình',
      status: 'COMPLETED',
      startAt: '2026-12-06T07:00:00Z',
      endAt: '2026-12-06T07:30:00Z',
    },
  }),
  useUpdateMeetingRecord: () => ({ mutate: mockMutate, isPending: false }),
}));

jest.mock('../src/firebase/ai', () => ({
  getGeminiModel: () => ({ generateContent: mockGenerateContent }),
}));

test('applies an edited summary only after lecturer confirmation', async () => {
  mockGenerateContent.mockResolvedValue({
    response: { text: () => 'Bổ sung kế hoạch kiểm thử.' },
  });
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(<MeetingRecordScreen />);
  });
  const field = (label: string) =>
    renderer.root.findAllByType(Field).find(node => node.props.label === label)!;
  const button = (title: string) =>
    renderer.root.findAllByType(Button).find(node => node.props.title === title)!;

  expect(button('Tạo bản tóm tắt').props.disabled).toBe(true);
  await act(async () => {
    field('Ghi chú').props.onChangeText('Cần thêm các bài test cho luồng đặt lịch.');
  });
  await act(async () => {
    await button('Tạo bản tóm tắt').props.onPress();
  });
  expect(field('Ghi chú').props.value).toBe('Cần thêm các bài test cho luồng đặt lịch.');
  expect(field('Bản nháp').props.value).toBe('Bổ sung kế hoạch kiểm thử.');
  expect(mockMutate).not.toHaveBeenCalled();

  await act(async () => {
    field('Bản nháp').props.onChangeText('Bổ sung kiểm thử đặt lịch.');
  });
  await act(async () => {
    button('Dùng bản tóm tắt').props.onPress();
  });
  await act(async () => {
    button('Lưu biên bản').props.onPress();
  });
  expect(mockMutate).toHaveBeenCalledWith(
    { id: 'booking-1', record: { attended: true, notes: 'Bổ sung kiểm thử đặt lịch.' } },
    expect.any(Object),
  );
});
