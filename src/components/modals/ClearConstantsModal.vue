<script>
import ModalWrapperChoice from "@/components/modals/ModalWrapperChoice";

export default {
  name: "ClearConstantsModal",
  components: {
    ModalWrapperChoice
  },
  data() {
    return {
      constantCount: 0,
    };
  },
  methods: {
    update() {
      this.constantCount = Object.keys(player.reality.automator.constants).length;
      if (this.constantCount === 0) this.emitClose();
    },
    deleteConstants() {
      player.reality.automator.constants = {};
      player.reality.automator.constantSortOrder = [];
    }
  }
};
</script>

<template>
  <ModalWrapperChoice
    @confirm="deleteConstants"
  >
    <template #header>
      {{ $t("automator.constants.deleteTitle") }}
    </template>
    <div class="c-modal-message__text">
      {{ $t("automator.constants.deleteQuestion") }}
      <br>
      <span class="l-lost-text">
        {{ $t("automator.constants.deleteWarning", { count: constantCount, amount: formatInt(constantCount) }) }}
      </span>
    </div>
    <template #confirm-text>
      {{ $t("automator.constants.deleteAll") }}
    </template>
  </ModalWrapperChoice>
</template>

<style scoped>
.l-lost-text {
  font-weight: bold;
  color: var(--color-bad);
}
</style>
