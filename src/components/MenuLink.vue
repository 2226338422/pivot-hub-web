<template>
  <el-button
    v-if="menu"
    :type="type === 'text' ? 'text' : 'default'"
    :class="{ 'menu-link-card': type === 'card' }"
    @click="navigate"
  >
    <i v-if="icon || menu.icon" :class="icon || menu.icon" aria-hidden="true"></i>
    <span class="menu-link-label">
      {{ title || menu.menuName }}
      <small v-if="description">{{ description }}</small>
    </span>
    <i v-if="type === 'card'" class="el-icon-arrow-right" aria-hidden="true"></i>
  </el-button>
</template>

<script>
function findMenu(nodes, code) {
  for (const node of nodes) {
    if (node.code === code) return node
    const child = node.children && findMenu(node.children, code)
    if (child) return child
  }
  return null
}

export default {
  name: 'MenuLink',

  props: {
    menuCode: {
      type: String,
      required: true
    },
    title: String,
    description: String,
    icon: String,
    type: {
      type: String,
      default: 'button',
      validator: value => ['button', 'card', 'text'].includes(value)
    }
  },

  computed: {
    menu() {
      const { menusLoaded, menuTree } = this.$store.state.system
      if (!menusLoaded || !this.menuCode) return null
      const menu = findMenu(menuTree, this.menuCode)
      return menu && menu.webUrl ? menu : null
    }
  },

  methods: {
    navigate() {
      if (this.menu && this.menu.webUrl !== this.$route.path) {
        return this.$router.push(this.menu.webUrl)
      }
    }
  }
}
</script>

<style scoped>
.menu-link-label {
  display: inline-block;
  vertical-align: middle;
  text-align: left;
}

i + .menu-link-label {
  margin-left: 5px;
}

small {
  display: block;
  margin-top: 5px;
  color: #767d89;
}

.menu-link-card {
  width: 100%;
  padding: 18px;
  text-align: left;
  border-radius: 12px;
}

.el-icon-arrow-right {
  float: right;
}
</style>
