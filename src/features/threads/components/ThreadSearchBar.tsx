import React from 'react';
import { View } from 'react-native';

import { useThreadStore } from '@/store/threadStore';
import { TextField } from '@/ui/TextField';
import { SearchIcon } from '@/ui/icons';
import { useTheme } from '@/theme/useTheme';

export function ThreadSearchBar() {
  const { colors, space } = useTheme();
  const query = useThreadStore((state) => state.searchQuery);
  const setQuery = useThreadStore((state) => state.setSearchQuery);

  return (
    <View style={{ paddingHorizontal: space.md, paddingBottom: space.sm }}>
      <TextField
        value={query}
        onChangeText={setQuery}
        placeholder="Search chats"
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
        left={<SearchIcon size={16} color={colors.textFaint} />}
      />
    </View>
  );
}
