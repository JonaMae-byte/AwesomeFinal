import React from 'react';
import { Text, View, ViewStyle, TextStyle } from 'react-native';
import { TextInput } from 'react-native-gesture-handler';

interface CustomTextInputProps {
  placeholder: string;
  label: string;
  labelStyle?: TextStyle;
  value: (text: string) => void;
  containerStyle?: ViewStyle;
  textStyle?: TextStyle;
}

const CustomTextInput: React.FC<CustomTextInputProps> = ({
  placeholder,
  label,
  labelStyle,
  value,
  containerStyle,
  textStyle,
}) => {
  return (
    <View style={containerStyle}>
      <Text style={labelStyle}>{label}</Text>
      <TextInput
        placeholder={placeholder}
        onChangeText={value}
        style={[
          textStyle,
          {
            width: '80%',
            borderBottomWidth: 1,
          },
        ]}
      />
    </View>
  );
};

export default CustomTextInput;