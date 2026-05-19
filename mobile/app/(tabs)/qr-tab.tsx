import { View } from 'react-native';

// Bu ekran hiçbir zaman gösterilmez.
// Tab'a tıklandığında listener ile /qr sayfasına yönlendirilir.
export default function QRTabPlaceholder() {
    return <View style={{ flex: 1, backgroundColor: '#111111' }} />;
}
