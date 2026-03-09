import { Dimensions, Text, View } from 'react-native'; import { TextInput } from 'react-native-gesture-handler';

const CustomTextInput = ({ placeholder, label, labelStyle, value, onChangeText, containerStyle, textStyle, }) => { const { width } = Dimensions.get('window');

return ( <View style={containerStyle}> <Text style={labelStyle}>{label}</Text>

  <TextInput
    placeholder={placeholder}
    value={value}
    onChangeText={onChangeText}
    style={[
      textStyle,
      {
        width: width * 0.9,
        borderBottomWidth: 1,
      },
    ]}
  />
</View>
); };

export default CustomTextInput;