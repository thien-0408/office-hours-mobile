import { ScrollView } from 'react-native';
import { Seg, type SegOption } from '../../../components';
import { campus } from '../../campusData';

export function LocationFloorSelector({
  blockCode,
  manualFloor,
  onChange,
}: {
  blockCode: string | null | undefined;
  manualFloor: number | null;
  onChange: (floor: number | null) => void;
}) {
  const block = campus.blocks.find(candidate => candidate.code === blockCode);
  if (!block) {
    return null;
  }
  const options: SegOption[] = [
    { value: 'auto', label: 'Tự động' },
    ...Array.from({ length: block.floors }, (_, i) => ({
      value: String(i + 1),
      label: `Tầng ${i + 1}`,
    })),
  ];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <Seg
        options={options}
        value={manualFloor === null ? 'auto' : String(manualFloor)}
        onChange={value => onChange(value === 'auto' ? null : Number(value))}
      />
    </ScrollView>
  );
}
